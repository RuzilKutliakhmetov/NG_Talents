import { messagesService } from '@/api/services/messages.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useMessageUnreadCount() {
	const userId = useCurrentUserId()
	return useQuery({
		queryKey: queryKeys.messages.unreadCount(userId),
		queryFn: messagesService.getMessageUnreadCount,
		enabled: Boolean(userId),
	})
}
