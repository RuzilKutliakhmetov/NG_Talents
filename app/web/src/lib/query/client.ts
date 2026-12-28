import { MutationCache, QueryClient } from "@tanstack/react-query";

import { normalizeApiError } from "@/lib/api/api-error";

export const queryClient: QueryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: async (error) => {
      const { code } = normalizeApiError(error);
      if (code === "APPLICATION_STATUS_CONFLICT") {
        await queryClient.invalidateQueries({ queryKey: ["applications"] });
      } else if (
        code === "VACANCY_STATUS_CONFLICT" ||
        code === "VACANCY_NOT_PUBLISHED" ||
        code === "VACANCY_NOT_FOUND"
      ) {
        await Promise.all(
          [
            "moderation",
            "employer",
            "vacancies",
            "public-employer",
            "candidate",
            "applications",
          ].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
        );
      }
    },
  }),
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 30 * 1000,
      gcTime: 5 * 60 * 1000,
    },
    mutations: {
      retry: false,
    },
  },
});

// Other sessions can withdraw a publication while this page is open.
const publicationRefresh = {
  staleTime: 0,
  refetchOnWindowFocus: true,
  refetchInterval: 30000,
};
for (const key of [
  ["vacancies"],
  ["public-employer"],
  ["applications", "candidate"],
  ["candidate", "favorites"],
  ["candidate", "history"],
]) {
  queryClient.setQueryDefaults(key, { ...publicationRefresh, gcTime: 0 });
}
