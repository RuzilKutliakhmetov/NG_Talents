import { MutationCache, QueryClient } from "@tanstack/react-query";

import { normalizeApiError } from "@/lib/api/api-error";

export const queryClient: QueryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: async (error) => {
      const { code } = normalizeApiError(error);
      if (code === "APPLICATION_STATUS_CONFLICT") {
        await queryClient.invalidateQueries({ queryKey: ["applications"] });
      } else if (code === "VACANCY_STATUS_CONFLICT") {
        await Promise.all(
          ["moderation", "employer", "vacancies"].map((key) =>
            queryClient.invalidateQueries({ queryKey: [key] }),
          ),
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
