import { queryKeys } from '@/config/query-cache.config'
import { type ModerationQueueQuery } from '@/types/moderation.interface'
import { moderationService } from '@/api/services/moderation.service'
import { useQuery } from '@tanstack/react-query'

export function useModerationQueue(query: ModerationQueueQuery) {
	return useQuery({
		queryKey: queryKeys.moderation.queue(query),
		queryFn: () => moderationService.getModerationQueue(query),
		retry: false,
	})
}
