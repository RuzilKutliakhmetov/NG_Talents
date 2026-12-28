import type { Prisma } from '../generated/prisma/client.js';
import {
  analyzeSnapshot,
  findDuplicate,
  HINT_RULES_VERSION,
} from './moderation-hints.js';

type Source = Prisma.VacancyGetPayload<{
  include: { requirements: true; certifications: true };
}>;

export function snapshot(v: Source): Prisma.JsonObject {
  const fields = [
    'title',
    'description',
    'responsibilities',
    'requirementsText',
    'conditions',
    'employmentType',
    'salaryMin',
    'salaryMax',
    'currency',
    'salaryGross',
    'locationRegion',
    'locationCity',
    'locationAddress',
    'workFormat',
    'schedule',
    'housingProvided',
    'flightProvided',
    'travelProvided',
    'medicalInsurance',
  ] as const;
  return {
    ...Object.fromEntries(fields.map((k) => [k, v[k]])),
    requirements: v.requirements.map(
      ({ type, name, description, required, sortOrder }) => ({
        type,
        name,
        description,
        required,
        sortOrder,
      }),
    ),
    certifications: v.certifications.map(({ type, name, required }) => ({
      type,
      name,
      required,
    })),
  };
}

export async function recordEdit(
  tx: Prisma.TransactionClient,
  actorId: string,
  before: Source,
  after: Source,
) {
  const a = snapshot(before),
    b = snapshot(after);
  const changes: Prisma.JsonObject = {};
  for (const k of Object.keys(b)) {
    if (JSON.stringify(a[k]) !== JSON.stringify(b[k]))
      changes[k] = { before: a[k], after: b[k] };
  }
  if (Object.keys(changes).length)
    await tx.vacancyEdit.create({
      data: { vacancyId: after.id, actorId, changes },
    });
}

export async function submitRound(
  tx: Prisma.TransactionClient,
  vacancy: Source,
  userId: string,
  repeat: boolean,
  reply?: string,
) {
  const vacancyId = vacancy.id;
  const previous = await tx.moderationRound.findFirst({
    where: { vacancyId },
    orderBy: { number: 'desc' },
    select: { number: true },
  });
  // Older rejected vacancies may have an audit trail but no migrated round.
  // Continue from the highest known round and never skip the first round.
  const nextNumber = (previous?.number ?? 0) + 1;
  const content = snapshot(vacancy);
  const duplicate = await findDuplicate(
    tx,
    vacancyId,
    vacancy.employerId,
    content,
  );
  const hints = analyzeSnapshot(content, duplicate);
  return tx.moderationRound.create({
    data: {
      vacancyId,
      number: nextNumber,
      submittedById: userId,
      submittedAt: new Date(),
      snapshot: content,
      hintsVersion: HINT_RULES_VERSION,
      hints: {
        create: hints.map((h) => ({ ...h, rulesVersion: HINT_RULES_VERSION })),
      },
      employerReply: reply || null,
    },
  });
}
