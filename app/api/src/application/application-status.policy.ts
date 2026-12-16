import { ApplicationStatus } from '../generated/prisma/client.js';

export type EmployerStatus = Exclude<ApplicationStatus, 'WITHDRAWN'>;

const withdrawable = new Set<ApplicationStatus>([
  ApplicationStatus.NEW,
  ApplicationStatus.VIEWED,
  ApplicationStatus.IN_REVIEW,
  ApplicationStatus.INTERVIEW,
  ApplicationStatus.OFFER,
]);

export function canWithdraw(status: ApplicationStatus) {
  return withdrawable.has(status);
}

export const employerTransitions: Record<
  ApplicationStatus,
  readonly EmployerStatus[]
> = {
  [ApplicationStatus.NEW]: [
    ApplicationStatus.VIEWED,
    ApplicationStatus.IN_REVIEW,
  ],
  [ApplicationStatus.VIEWED]: [
    ApplicationStatus.NEW,
    ApplicationStatus.IN_REVIEW,
  ],
  [ApplicationStatus.IN_REVIEW]: [
    ApplicationStatus.VIEWED,
    ApplicationStatus.INTERVIEW,
    ApplicationStatus.REJECTED,
  ],
  [ApplicationStatus.INTERVIEW]: [
    ApplicationStatus.OFFER,
    ApplicationStatus.REJECTED,
  ],
  [ApplicationStatus.OFFER]: [
    ApplicationStatus.HIRED,
    ApplicationStatus.REJECTED,
  ],
  [ApplicationStatus.HIRED]: [],
  [ApplicationStatus.REJECTED]: [],
  [ApplicationStatus.WITHDRAWN]: [],
};

export function canEmployerTransition(
  from: ApplicationStatus,
  to: ApplicationStatus,
) {
  return (
    to !== ApplicationStatus.WITHDRAWN && employerTransitions[from].includes(to)
  );
}
