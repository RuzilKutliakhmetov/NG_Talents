// Read-only inventory. Never infer that a reported object can safely be removed.

import { ConfigService } from '@nestjs/config';
import configuration from '../dist/config/configuration.js';
import { PrismaService } from '../dist/prisma/prisma.service.js';
import { createStorage } from '../dist/storage/storage.module.js';
import { pathToFileURL } from 'node:url';

export async function inspectStorage(db, storage) {
  const [resumes, documents, logos, jobs] = await db.$transaction(
    [
      db.resume.findMany({
        where: { storageKey: { not: null } },
        select: { id: true, storageKey: true },
      }),
      db.candidateDocument.findMany({ select: { id: true, storageKey: true } }),
      db.employer.findMany({
        where: { logoStorageKey: { not: null } },
        select: { logoStorageKey: true },
      }),
      db.storageCleanup.findMany({
        select: {
          id: true,
          target: true,
          storageKey: true,
          attempts: true,
          availableAt: true,
        },
      }),
    ],
    { isolationLevel: 'RepeatableRead' },
  );
  const known = new Set(logos.map((row) => row.logoStorageKey));
  const pending = new Set(
    jobs
      .filter((job) => job.target === storage.target)
      .map((job) => job.storageKey),
  );
  const missing = [],
    unreferenced = [];
  for (const [model, rows] of [
    ['Resume', resumes],
    ['CandidateDocument', documents],
  ]) {
    for (const { id, storageKey } of rows) {
      known.add(storageKey);
      if (!(await storage.exists(storageKey)))
        missing.push({ model, id, storageKey });
    }
  }
  for await (const key of storage.listCandidateKeys()) {
    if (!known.has(key) && !pending.has(key)) unreferenced.push(key);
  }
  return {
    missing,
    unreferenced,
    queue: jobs.map(({ id, target, attempts, availableAt }) => ({
      id,
      currentTarget: target === storage.target,
      attempts,
      availableAt,
    })),
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { config: loadEnv } = await import('dotenv');
  loadEnv({ quiet: true });
  const config = new ConfigService(configuration());
  const db = new PrismaService(config);
  try {
    const report = await inspectStorage(db, createStorage(config));
    console.log(JSON.stringify(report, null, 2));
    if (
      report.missing.length ||
      report.unreferenced.length ||
      report.queue.some((job) => !job.currentTarget || job.attempts)
    )
      process.exitCode = 2;
  } finally {
    await db.$disconnect();
  }
}
