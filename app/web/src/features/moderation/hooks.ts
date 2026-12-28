import { useQuery } from "@tanstack/react-query";
import { fetchWorkspaceQueue } from "./api";
export function useWorkspaceQueue(params: URLSearchParams) {
  const actor = authStore((s) => s.user?.id);
  return useQuery({
    queryKey: ["moderation", "workspace", actor, params.toString()],
    enabled: !!actor,
    queryFn: ({ signal }) => fetchWorkspaceQueue(params, signal),
    retry: false,
    refetchInterval: 30000,
  });
}

import { authStore } from "@/features/auth/store";
import { apiClient } from "@/lib/api/client";

import { getModerationQueue, getVacancyModerationAudit } from "./api";
import type { ModerationQueueQuery, ReviewVacancy } from "./types";

const moderationKeys = {
  queue: (query: ModerationQueueQuery) =>
    ["moderation", "queue", query] as const,
  audit: (vacancyId: string) =>
    ["moderation", "audit", vacancyId, { page: 1, limit: 20 }] as const,
};

export function useModerationQueue(query: ModerationQueueQuery) {
  return useQuery({
    queryKey: moderationKeys.queue(query),
    queryFn: () => getModerationQueue(query),
    retry: false,
  });
}

export function useModerationVacancy(vacancyId: string) {
  const actorId = authStore((s) => s.user?.id);
  return useQuery({
    queryKey: ["moderation", "detail", actorId, vacancyId],
    queryFn: async () =>
      (
        await apiClient.get<ReviewVacancy>(
          "/moderation/vacancies/" + encodeURIComponent(vacancyId),
        )
      ).data,
    refetchInterval: 30000,
    enabled: Boolean(actorId && vacancyId),
    retry: false,
  });
}

export function useVacancyModerationAudit(vacancyId: string, enabled = true) {
  return useQuery({
    queryKey: moderationKeys.audit(vacancyId),
    queryFn: () => getVacancyModerationAudit(vacancyId),
    enabled: Boolean(vacancyId && enabled),
    retry: false,
  });
}
