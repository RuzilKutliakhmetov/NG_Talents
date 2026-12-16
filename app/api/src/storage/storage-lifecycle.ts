import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import type { Prisma, StorageCleanup } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from './storage.service.js';
import type { validateUploadedFile } from './uploaded-file.js';

const log = new Logger('StorageCleanup');
const uploadGraceMs = 60 * 60 * 1000;
const leaseMs = 5 * 60 * 1000;

// Reserve cleanup before writing bytes. A committed metadata insert cancels
// the reservation in the same transaction, even if the client loses the reply.
export async function uploadWithMetadata<T>(
  db: PrismaService,
  storage: StorageService,
  storageKey: string,
  file: ReturnType<typeof validateUploadedFile>,
  save: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  const target = storage.target;
  const job = await db.storageCleanup.create({
    data: {
      target,
      storageKey,
      availableAt: new Date(Date.now() + uploadGraceMs),
    },
  });
  try {
    try {
      await storage.putObject(
        storageKey,
        file.buffer,
        file.mimeType,
        file.sizeBytes,
      );
    } catch {
      throw new InternalServerErrorException({
        code: 'STORAGE_UPLOAD_FAILED',
        message: 'File upload failed',
      });
    }
    return await db.$transaction(async (tx) => {
      const cancelled = await tx.storageCleanup.deleteMany({
        where: { id: job.id, attempts: 0 },
      });
      if (!cancelled.count)
        throw new ConflictException('Upload expired. Retry the upload.');
      return save(tx);
    });
  } catch (error) {
    // Never delete files directly on an ambiguous commit. If the reservation
    // vanished, the worker checks live references before touching the object.
    try {
      await db.storageCleanup.upsert({
        where: { id: job.id },
        create: { id: job.id, target, storageKey },
        update: { availableAt: new Date() },
      });
    } catch {
      log.warn(
        'Cleanup scheduling unavailable. Pending reservations will expire.',
      );
    }
    throw error;
  }
}

export async function queueDeletion(
  tx: Prisma.TransactionClient,
  storage: StorageService,
  storageKey: string | null,
  userId: string,
) {
  if (!storageKey) return;
  if (
    !storageKey.startsWith('candidates/' + userId + '/') ||
    !managedKey(storageKey)
  ) {
    log.warn('Unrecognized file key left for manual reconciliation');
    return;
  }
  await tx.storageCleanup.create({
    data: { target: storage.target, storageKey },
  });
}

function managedKey(key: string) {
  return /^candidates\/[a-zA-Z0-9_-]+\/(resume|document|candidate-document)\/[a-f0-9-]{36}\.(pdf|docx)$/.test(
    key,
  );
}

@Injectable()
export class StorageCleanupWorker implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  private running = false;
  constructor(
    private readonly db: PrismaService,
    private readonly storage: StorageService,
  ) {}
  onModuleInit() {
    this.timer = setInterval(() => {
      void this.drain().catch(() =>
        log.error('Storage cleanup queue unavailable'),
      );
    }, 10000);
    this.timer.unref();
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }
  async drain() {
    if (this.running) return;
    this.running = true;
    try {
      const jobs = await this.db.storageCleanup.findMany({
        where: {
          target: this.storage.target,
          availableAt: { lte: new Date() },
        },
        orderBy: [{ availableAt: 'asc' }, { id: 'asc' }],
        take: 25,
      });
      for (const job of jobs) await this.process(job);
    } finally {
      this.running = false;
    }
  }

  private async process(job: StorageCleanup) {
    const { id, storageKey, attempts } = job;
    const queue = this.db.storageCleanup;
    const claimed = await queue.updateMany({
      where: { id, attempts, availableAt: { lte: new Date() } },
      data: {
        attempts: { increment: 1 },
        availableAt: new Date(Date.now() + leaseMs),
      },
    });
    if (!claimed.count) return;
    const where = { id, attempts: attempts + 1 };
    try {
      const select = { id: true };
      const linked =
        (await this.db.resume.findFirst({ where: { storageKey }, select })) ??
        (await this.db.candidateDocument.findFirst({
          where: { storageKey },
          select,
        })) ??
        (await this.db.employer.findFirst({
          where: { logoStorageKey: storageKey },
          select,
        }));
      if (!linked && managedKey(storageKey))
        await this.storage.deleteObject(storageKey);
      await queue.deleteMany({ where });
    } catch {
      const delay = Math.min(30000 * 2 ** Math.min(attempts, 7), 3600000);
      log.warn(
        'Retrying cleanup job ' + id + ' after attempt ' + (attempts + 1),
      );
      await queue.updateMany({
        where,
        data: { availableAt: new Date(Date.now() + delay) },
      });
    }
  }
}
