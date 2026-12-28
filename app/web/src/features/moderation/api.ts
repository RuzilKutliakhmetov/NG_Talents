import { apiClient } from "@/lib/api/client";
import type { QueueResult } from "./queue-state";
export async function fetchWorkspaceQueue(
  params: URLSearchParams,
  signal: AbortSignal,
) {
  return (
    await apiClient.get<QueueResult>("/moderation/vacancies", {
      params,
      signal,
    })
  ).data;
}

import type { ModerationAuditPage, ModerationQueueQuery } from "./types";
import type { ManagedVacancyList } from "@/features/employer/types";

export async function getModerationQueue(
  query: ModerationQueueQuery,
): Promise<ManagedVacancyList> {
  const { data } = await apiClient.get<ManagedVacancyList>(
    "/moderation/vacancies",
    { params: query },
  );
  return data;
}

export async function getVacancyModerationAudit(
  vacancyId: string,
  page = 1,
  limit = 20,
): Promise<ModerationAuditPage> {
  const { data } = await apiClient.get<ModerationAuditPage>(
    `/moderation/vacancies/${encodeURIComponent(vacancyId)}/audit`,
    { params: { page, limit } },
  );
  return data;
}
