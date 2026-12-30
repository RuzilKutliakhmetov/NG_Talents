import { messagesService } from '@/api/services/messages.service'
import { queryKeys } from '@/config/query-cache.config'
import type { ConversationListParams } from '@/types/messages.interface'
import { useQuery } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useConversations(params: ConversationListParams) {
	const userId = useCurrentUserId()
	return useQuery({
		queryKey: queryKeys.messages.list(userId, params),
		queryFn: () => messagesService.getConversations(params),
		enabled: Boolean(userId),
	})
}
