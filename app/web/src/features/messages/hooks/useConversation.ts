import { messagesService } from '@/api/services/messages.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useConversation(
	conversationId: string,
	refreshPresence = false,
) {
	const userId = useCurrentUserId()
	return useQuery({
		queryKey: queryKeys.messages.detail(userId, conversationId),
		refetchOnWindowFocus: true,
		staleTime: 0,
		queryFn: () => messagesService.getConversation(conversationId),
		enabled: Boolean(userId && conversationId),
		refetchInterval: refreshPresence ? 30_000 : false,
		refetchIntervalInBackground: refreshPresence,
	})
}
