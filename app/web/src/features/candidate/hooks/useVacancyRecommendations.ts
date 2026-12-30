import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export function useVacancyRecommendations(
	userId: string,
	resumeId: string,
	hidden: boolean,
) {
	const client = useQueryClient()
	const key = queryKeys.candidate.recommendations(userId)
	const query = useQuery({
		queryKey: queryKeys.candidate.recommendationList(userId, resumeId, hidden),
		queryFn: async () =>
			candidateService.getRecommendations({
				resumeId: resumeId || undefined,
				hidden,
			}),
		staleTime: 0,
		gcTime: 0,
		refetchOnWindowFocus: true,
		refetchInterval: 30000,
		retry: false,
	})
	const change = useMutation({
		mutationFn: (id: string) =>
			candidateService.setRecommendationHidden(id, !hidden),
		onSuccess: () => client.invalidateQueries({ queryKey: key }),
	})
	return { query, change }
}
