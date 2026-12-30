import { messagesService } from '@/api/services/messages.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useMessageTemplates(enabled = true) {
	const userId = useCurrentUserId()
	return useQuery({
		queryKey: queryKeys.messages.templates(userId),
		queryFn: messagesService.getMessageTemplates,
		enabled: Boolean(userId && enabled),
	})
}
