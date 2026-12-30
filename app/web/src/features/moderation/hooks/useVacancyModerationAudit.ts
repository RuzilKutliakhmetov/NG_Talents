import { queryKeys } from '@/config/query-cache.config'
import { moderationService } from '@/api/services/moderation.service'
import { useQuery } from '@tanstack/react-query'

export function useVacancyModerationAudit(vacancyId: string, enabled = true) {
	return useQuery({
		queryKey: queryKeys.moderation.audit(vacancyId),
		queryFn: () => moderationService.getVacancyModerationAudit(vacancyId),
		enabled: Boolean(vacancyId && enabled),
		retry: false,
	})
}
