import { moderationService } from '@/api/services/moderation.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useModerationRules(
	options: { enabled?: boolean; retry?: boolean } = {},
) {
	return useQuery({
		queryKey: queryKeys.moderation.rules(),
		queryFn: () => moderationService.getRules(),
		...options,
	})
}
