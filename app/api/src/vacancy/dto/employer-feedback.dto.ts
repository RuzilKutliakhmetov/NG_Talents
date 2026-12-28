import type { Prisma } from '../../generated/prisma/client.js';

export interface EmployerFeedbackDto {
  action: string;
  decidedAt: Date;
  comment: string | null;
  reasons: { code: string; label: string }[];
  round: number | null;
  issues: { field: string; quote: string; comment: string }[];
}

// Explicit projection keeps reviewer identities, notes and internal findings private.
export const feedbackSelect = {
  action: true,
  createdAt: true,
  comment: true,
  reasons: true,
  round: {
    select: {
      number: true,
      issues: {
        where: {
          visibleToEmployer: true,
          OR: [{ resolved: null }, { resolved: false }],
        },
        orderBy: { createdAt: 'asc' },
        select: { field: true, quote: true, comment: true },
      },
    },
  },
} satisfies Prisma.VacancyModerationAuditSelect;

export function employerFeedback(
  event:
    | Prisma.VacancyModerationAuditGetPayload<{ select: typeof feedbackSelect }>
    | undefined,
): EmployerFeedbackDto | null {
  if (!event) return null;
  const reasons = Array.isArray(event.reasons)
    ? event.reasons.flatMap((item) =>
        item &&
        typeof item === 'object' &&
        !Array.isArray(item) &&
        typeof item.code === 'string' &&
        typeof item.label === 'string'
          ? [{ code: item.code, label: item.label }]
          : [],
      )
    : [];
  return {
    action: event.action,
    decidedAt: event.createdAt,
    comment: event.comment,
    reasons,
    round: event.round?.number ?? null,
    issues:
      event.action === 'RETURN_FOR_REVISION' || event.action === 'REJECT'
        ? (event.round?.issues ?? [])
        : [],
  };
}
