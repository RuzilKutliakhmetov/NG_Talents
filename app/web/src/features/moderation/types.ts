import type { PaginatedResponse, VacancyStatus } from "@/types/api";

import type { ManagedVacancy } from "@/features/employer/types";

export type VacancyModerationAction =
  | "SUBMIT"
  | "RETURN_FOR_REVISION"
  | "UNPUBLISH"
  | "RELEASE"
  | "REASSIGN"
  | "START_MODERATION"
  | "APPROVE"
  | "REJECT"
  | "RESUBMIT";

export interface ModerationAuditEntry {
  id: string;
  action: VacancyModerationAction;
  fromStatus: VacancyStatus | null;
  toStatus: VacancyStatus | null;
  comment: string | null;
  actor: {
    id: string;
    role: "ADMIN" | "MODERATOR";
  };
  createdAt: string;
}

export type ModerationAuditPage = PaginatedResponse<ModerationAuditEntry>;

import type { Entry } from "./queue-state";
export type ReviewVacancy = ManagedVacancy &
  Pick<Entry, "warnings" | "group"> & {
    employer: {
      active: number;
      previouslyRejected: number;
      inn: string;
      verifiedAt: string | null;
    };
    lastDecision: {
      createdAt: string;
      roundId: string | null;
      actor: {
        id: string;
        firstName: string | null;
        lastName: string | null;
      } | null;
    } | null;
    availableActions: string[];
    previousIssues: {
      id: string;
      quote: string;
      comment: string;
      resolved: boolean | null;
    }[];
    round: {
      submittedAt: string;
      number: number;
      issues: {
        id: string;
        field: string;
        quote: string;
        startOffset: number;
        comment: string;
        visibleToEmployer: boolean;
      }[];
      id: string;
      version: number;
      answers: string[] | Record<string, never>;
      leaseUntil: string | null;
      assignedTo: {
        id: string;
        firstName: string | null;
        lastName: string | null;
      } | null;
      employerReply: string | null;
      notes: { body: string; version: number }[];
    } | null;
  };

export interface ModerationQueueQuery {
  page: number;
  limit: number;
  status?: Extract<VacancyStatus, "PENDING_MODERATION" | "MODERATION">;
  search?: string;
}
