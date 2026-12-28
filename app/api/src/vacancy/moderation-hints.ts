import { Prisma } from '../generated/prisma/client.js';

export const HINT_RULES_VERSION = 1;

export type HintInput = {
  type: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  field: string;
  startOffset: number;
  endOffset: number;
  quote: string;
  message: string;
};

function normalize(value: unknown) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function textAt(snapshot: Prisma.JsonObject, field: string) {
  const value = snapshot[field];
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value
      .map((item) =>
        item && typeof item === 'object'
          ? Object.values(item as Record<string, unknown>)
              .filter((part) => typeof part === 'string')
              .join(' ')
          : String(item ?? ''),
      )
      .join('\n');
  }
  return '';
}

function matchHints(
  snapshot: Prisma.JsonObject,
  field: string,
  pattern: RegExp,
  type: string,
  severity: HintInput['severity'],
  message: string,
) {
  const text = textAt(snapshot, field);
  pattern.lastIndex = 0;
  const match = pattern.exec(text);
  if (!match) return [];
  const quote = (match[0] || '').slice(0, 2000);
  const startOffset = match.index;
  return [
    {
      type,
      severity,
      field,
      startOffset,
      endOffset: Math.min(text.length, startOffset + quote.length),
      quote,
      message,
    },
  ];
}

export function analyzeSnapshot(
  snapshot: Prisma.JsonObject,
  duplicate: boolean,
): HintInput[] {
  const hints: HintInput[] = [];

  if (duplicate)
    hints.push({
      type: 'DUPLICATE',
      severity: 'HIGH',
      field: 'title',
      startOffset: 0,
      endOffset: String(snapshot.title ?? '').length,
      quote: String(snapshot.title ?? '').slice(0, 2000),
      message:
        'Название или описание совпадает с другой вакансией работодателя.',
    });

  const textFields = [
    'title',
    'description',
    'responsibilities',
    'requirementsText',
    'conditions',
    'schedule',
    'locationAddress',
  ];
  for (const field of textFields) {
    hints.push(
      ...matchHints(
        snapshot,
        field,
        /(?:https?:\/\/|t\.me\/|telegram|whatsapp|vk\.com|wa\.me|bit\.ly)[^\s,;)]+/iu,
        'LINK',
        'MEDIUM',
        'В тексте найдено сообщение или ссылка на внешний мессенджер.',
      ),
      ...matchHints(
        snapshot,
        field,
        /(?:\+7|8)[\s(-]*\d{3}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}|[\w.+-]+@[\w-]+\.[\w.-]+/iu,
        'CONTACT',
        'MEDIUM',
        'В тексте обнаружены контактные данные.',
      ),
      ...matchHints(
        snapshot,
        field,
        /(?<![а-яё])(?:возраст(?:ом)?|женщин(?:а|ы)|мужчин(?:а|ы)|пол(?:а)?|национальность)(?![а-яё])/iu,
        'DISCRIMINATION',
        'HIGH',
        'Фраза может содержать дискриминационный критерий.',
      ),
      ...matchHints(
        snapshot,
        field,
        /(?:предоплат|перевод(?:ите)? денег|криптовалют|депозит|залог|обещан.{0,100}доход)/iu,
        'FRAUD',
        'HIGH',
        'Текст содержит признаки потенциального мошенничества.',
      ),
      ...matchHints(
        snapshot,
        field,
        /(?:срочно нужен|легкие деньги|быстрый заработок|без опыта|работа на дому)/iu,
        'LEXICON',
        'MEDIUM',
        'Обнаружена рекламная или подозрительная лексика.',
      ),
    );
  }

  const min =
    typeof snapshot.salaryMin === 'number' ? snapshot.salaryMin : null;
  const max =
    typeof snapshot.salaryMax === 'number' ? snapshot.salaryMax : null;
  if (
    (min !== null && min < 100) ||
    (max !== null && max < 100) ||
    (min !== null && max !== null && min > max)
  )
    hints.push({
      type: 'SALARY',
      severity: 'HIGH',
      field: 'salary',
      startOffset: 0,
      endOffset: 0,
      quote: `min=${String(min ?? '')}; max=${String(max ?? '')}`,
      message: 'Указанный диапазон оплаты выглядит некорректно.',
    });

  return hints.filter(
    (hint, index, all) =>
      all.findIndex(
        (candidate) =>
          candidate.type === hint.type &&
          candidate.field === hint.field &&
          candidate.startOffset === hint.startOffset &&
          candidate.quote === hint.quote,
      ) === index,
  );
}

export async function replaceRoundHints(
  tx: Prisma.TransactionClient,
  roundId: string,
  snapshot: Prisma.JsonObject,
  duplicate: boolean,
) {
  const hints = analyzeSnapshot(snapshot, duplicate);
  await tx.moderationHint.deleteMany({ where: { roundId } });
  await tx.moderationRound.update({
    where: { id: roundId },
    data: { hintsVersion: HINT_RULES_VERSION },
  });
  if (hints.length)
    await tx.moderationHint.createMany({
      data: hints.map((hint) => ({
        roundId,
        rulesVersion: HINT_RULES_VERSION,
        ...hint,
      })),
    });
  return hints;
}

export async function findDuplicate(
  tx: Prisma.TransactionClient,
  vacancyId: string,
  employerId: string,
  snapshot: Prisma.JsonObject,
) {
  const title = normalize(snapshot.title);
  const description = normalize(snapshot.description);
  if (!title && !description) return false;
  const candidates = await tx.vacancy.findMany({
    where: {
      employerId,
      id: { not: vacancyId },
      status: { notIn: ['DRAFT', 'CLOSED', 'ARCHIVED'] },
    },
    take: 50,
    orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
    select: { title: true, description: true },
  });
  return candidates.some(
    (candidate) =>
      normalize(candidate.title) === title ||
      (description.length >= 30 &&
        normalize(candidate.description) === description),
  );
}
