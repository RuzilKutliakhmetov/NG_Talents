// Requires a disposable, freshly migrated PostgreSQL database and a built API.
import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';
import { ResumeService } from '../dist/resume/resume.service.js';
import { CandidateDocumentService } from '../dist/candidate-document/candidate-document.service.js';
import { LocalStorageAdapter } from '../dist/storage/local-storage.adapter.js';
import { StorageService } from '../dist/storage/storage.service.js';

import { StorageCleanupWorker } from '../dist/storage/storage-lifecycle.js';
import { inspectStorage } from './storage-audit.mjs';
import { createStorageKey } from '../dist/storage/storage-key.js';

const connectionString = process.env.STATUS_TEST_DATABASE_URL;
const url = new URL(connectionString);
assert.equal(url.hostname, '127.0.0.1');
assert.equal(url.pathname, '/ng_status_test');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
after(() => db.$disconnect());
assert.equal(await db.user.count(), 0, 'Use an empty test database');
const rootDir = await mkdtemp(path.join(tmpdir(), 'ng-storage-test-'));
after(() => rm(rootDir, { recursive: true, force: true }));
const adapter = new LocalStorageAdapter({
  rootDir,
  publicBaseUrl: 'http://localhost:3000/storage',
  presignedUrlExpiresSeconds: 300,
});
const storage = new StorageService(adapter);
const user = await db.user.create({
  data: {
    email: 'files@example.test',
    passwordHash: 'unused',
    candidateProfile: { create: {} },
  },
});
const uid = user.id;
const file = {
  buffer: Buffer.from('test'),
  originalname: 'test.pdf',
  mimetype: 'application/pdf',
};
const input = { title: 'test', type: 'CERTIFICATE' };
const docs = new CandidateDocumentService(db, storage);
const resumes = new ResumeService(db, storage);

test('database deletion failure preserves both document and file', async () => {
  const { id } = await docs.create(uid, input, file);
  const failing = db.$extends({
    query: {
      candidateDocument: {
        delete() {
          throw Error('database unavailable');
        },
      },
    },
  });
  await assert.rejects(
    new CandidateDocumentService(failing, storage).remove(uid, id),
    /database unavailable/,
  );
  const row = await db.candidateDocument.findUniqueOrThrow({ where: { id } });
  assert.equal(await storage.exists(row.storageKey), true);
});
const drain = () => new StorageCleanupWorker(db, storage).drain();
const documentRow = async (id) =>
  db.candidateDocument.findUniqueOrThrow({ where: { id } });
const makeDue = async (id) =>
  db.storageCleanup.update({
    where: { id },
    data: { availableAt: new Date(0) },
  });

test('enqueue failure rolls back document deletion', async () => {
  const { id } = await docs.create(uid, input, file);
  const failing = db.$extends({
    query: {
      storageCleanup: {
        create() {
          throw Error('queue down');
        },
      },
    },
  });
  await assert.rejects(
    new CandidateDocumentService(failing, storage).remove(uid, id),
    /queue down/,
  );
  const row = await documentRow(id);
  assert.equal(await storage.exists(row.storageKey), true);
});

test('metadata rollback after successful upload leaves a durable cleanup job', async () => {
  const failing = db.$extends({
    query: {
      candidateDocument: {
        create() {
          throw Error('failed insert');
        },
      },
    },
  });
  await assert.rejects(
    new CandidateDocumentService(failing, storage).create(uid, input, file),
    /failed insert/,
  );
  const job = await db.storageCleanup.findFirstOrThrow();
  assert.ok(await storage.exists(job.storageKey));
  await drain();
  assert.equal(await storage.exists(job.storageKey), false);
  assert.equal(await db.storageCleanup.count(), 0);
});

test('timeout after writing bytes leaves no resume and retries cleanup', async () => {
  const partial = Object.create(storage);
  partial.putObject = async (...args) => {
    await storage.putObject(...args);
    throw Error('timeout');
  };
  await assert.rejects(
    new ResumeService(db, partial).create(uid, { title: 'retry' }, file),
    (e) => e.getResponse().code === 'STORAGE_UPLOAD_FAILED',
  );
  const job = await db.storageCleanup.findFirstOrThrow();
  assert.equal(
    await db.resume.count({ where: { storageKey: job.storageKey } }),
    0,
  );
  await drain();
  assert.equal(await storage.exists(job.storageKey), false);
});

test('lost commit response never causes deletion of a linked object', async () => {
  const ambiguous = {
    candidateProfile: db.candidateProfile,
    storageCleanup: db.storageCleanup,
    $transaction: async (cb) => {
      await db.$transaction(cb);
      throw Error('lost response');
    },
  };
  await assert.rejects(
    new CandidateDocumentService(ambiguous, storage).create(uid, input, file),
    /lost response/,
  );
  const job = await db.storageCleanup.findFirstOrThrow();
  assert.equal(
    await db.candidateDocument.count({ where: { storageKey: job.storageKey } }),
    1,
  );
  await drain();
  assert.ok(await storage.exists(job.storageKey));
  assert.equal(await db.storageCleanup.count(), 0);
});

test('draft resume cleanup survives storage outage and worker restart', async () => {
  const { id } = await resumes.create(uid, { title: 'sample' }, file);
  await assert.rejects(resumes.remove(uid, id), (e) => e.getStatus() === 409);
  const { storageKey } = await db.resume.update({
    where: { id },
    data: { status: 'DRAFT' },
  });
  await resumes.remove(uid, id);
  assert.equal(await db.resume.count({ where: { id } }), 0);
  assert.ok(await storage.exists(storageKey));
  const offline = Object.create(storage);
  offline.deleteObject = async () => {
    throw Error('offline');
  };
  await new StorageCleanupWorker(db, offline).drain();
  const job = await db.storageCleanup.findFirstOrThrow({
    where: { storageKey },
  });
  assert.equal(job.attempts, 1);
  assert.ok(job.availableAt.getTime() > Date.now());
  assert.ok(await storage.exists(storageKey));
  await makeDue(job.id);
  await Promise.all([drain(), drain()]);
  assert.equal(await storage.exists(storageKey), false);
  assert.equal(await db.storageCleanup.count(), 0);
});

test('two links retain the object until both are removed', async () => {
  const { id } = await docs.create(uid, input, file);
  const { storageKey, candidateProfileId } = await documentRow(id);
  const copy = await db.resume.create({
    data: { title: 'second', userId: uid, candidateProfileId, storageKey },
  });
  await docs.remove(uid, id);
  await drain();
  assert.ok(await storage.exists(storageKey));
  await resumes.remove(uid, copy.id);
  await drain();
  assert.equal(await storage.exists(storageKey), false);
});

test('expired reservations and interrupted deletes recover, another target is untouched', async () => {
  const key = createStorageKey('resume', uid, 'pdf');
  const data = { storageKey: key, target: storage.target };
  await storage.putObject(key, file.buffer, file.mimetype);
  const expired = await db.storageCleanup.create({
    data: { ...data, availableAt: new Date(0) },
  });
  const other = await db.storageCleanup.create({
    data: { ...data, target: 'other' },
  });
  await drain();
  assert.equal(await storage.exists(key), false);
  assert.equal(await db.storageCleanup.count({ where: { id: expired.id } }), 0);
  assert.equal(await db.storageCleanup.count({ where: { id: other.id } }), 1);
  await db.storageCleanup.create({
    data: { ...data, attempts: 1, availableAt: new Date(0) },
  });
  await drain();
  assert.equal(
    await db.storageCleanup.count({ where: { target: storage.target } }),
    0,
  );
});

test('read-only audit reports missing and orphaned files separately from pending cleanup', async () => {
  const { id } = await docs.create(uid, input, file);
  const row = await documentRow(id);
  await storage.deleteObject(row.storageKey);
  const orphan = createStorageKey('resume', uid, 'pdf');
  await storage.putObject(orphan, file.buffer, file.mimetype);
  const pending = await docs.create(uid, input, file);
  const pendingKey = (await documentRow(pending.id)).storageKey;
  await docs.remove(uid, pending.id);
  const report = await inspectStorage(db, storage);
  assert.deepEqual(report.unreferenced, [orphan]);
  assert.deepEqual(report.missing, [
    { model: 'CandidateDocument', id, storageKey: row.storageKey },
  ]);
  assert.ok(report.queue.some((j) => j.currentTarget));
  assert.equal((await documentRow(id)).storageKey, row.storageKey);
  assert.ok(await storage.exists(pendingKey));
  assert.ok(await storage.exists(orphan));
  await drain();
  assert.ok(await storage.exists(orphan));
});

test('an upload cannot commit metadata after its reservation was claimed', async () => {
  const delayed = Object.create(storage);
  delayed.putObject = async (key, ...args) => {
    const job = await db.storageCleanup.findFirstOrThrow({
      where: { storageKey: key },
    });
    await makeDue(job.id);
    await drain();
    await storage.putObject(key, ...args);
  };
  const before = await db.candidateDocument.count();
  await assert.rejects(
    new CandidateDocumentService(db, delayed).create(uid, input, file),
    (e) => e.getStatus() === 409,
  );
  assert.equal(await db.candidateDocument.count(), before);
  const retry = await db.storageCleanup.findFirstOrThrow({
    where: { target: storage.target },
  });
  await drain();
  assert.equal(await storage.exists(retry.storageKey), false);
});

test('S3 adapter retries a failed deletion against a local HTTP fixture', async () => {
  const { createServer } = await import('node:http');
  const { S3StorageAdapter } =
    await import('../dist/storage/s3-storage.adapter.js');
  const objects = new Set();
  let fail = true;
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    req.resume();
    if (req.method === 'PUT') {
      objects.add(path);
      res.writeHead(200).end();
    } else if (req.method === 'DELETE' && fail)
      res
        .writeHead(403, { 'Content-Type': 'application/xml' })
        .end('<Error><Code>AccessDenied</Code></Error>');
    else if (req.method === 'DELETE') {
      objects.delete(path);
      res.writeHead(204).end();
    } else if (req.method === 'HEAD')
      res.writeHead(objects.has(path) ? 200 : 404).end();
    else res.writeHead(405).end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const s3 = new StorageService(
      new S3StorageAdapter({
        endpoint: 'http://127.0.0.1:' + server.address().port,
        region: 'us-east-1',
        accessKey: 'local',
        secretKey: 'fixture',
        bucket: 'test',
        forcePathStyle: true,
        presignedUrlExpiresSeconds: 300,
      }),
    );
    const service = new CandidateDocumentService(db, s3);
    const { id } = await service.create(uid, input, file);
    const { storageKey } = await documentRow(id);
    assert.ok(await s3.exists(storageKey));
    await service.remove(uid, id);
    await new StorageCleanupWorker(db, s3).drain();
    const job = await db.storageCleanup.findFirstOrThrow({
      where: { storageKey },
    });
    assert.equal(job.attempts, 1);
    assert.ok(await s3.exists(storageKey));
    fail = false;
    await makeDue(job.id);
    await new StorageCleanupWorker(db, s3).drain();
    assert.equal(await s3.exists(storageKey), false);
    assert.equal(await db.storageCleanup.count({ where: { storageKey } }), 0);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
