import { queryKeys } from '@/config/query-cache.config'
import { moderationService } from '@/api/services/moderation.service'
import { authStore } from '@features/auth/store'
import { useQuery } from '@tanstack/react-query'

export function useModerationVacancy(vacancyId: string) {
	const actorId = authStore(s => s.user?.id)
	return useQuery({
		queryKey: queryKeys.moderation.detail(actorId, vacancyId),
		queryFn: async () => moderationService.getReview(vacancyId),
		refetchInterval: 30000,
		enabled: Boolean(actorId && vacancyId),
		retry: false,
	})
}
