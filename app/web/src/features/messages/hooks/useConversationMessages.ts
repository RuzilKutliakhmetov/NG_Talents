import { messagesService } from '@/api/services/messages.service'
import { queryKeys } from '@/config/query-cache.config'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useConversationMessages(conversationId: string) {
	const userId = useCurrentUserId()
	return useInfiniteQuery({
		queryKey: queryKeys.messages.messages(userId, conversationId),
		queryFn: ({ pageParam }) =>
			messagesService.getConversationMessages(conversationId, pageParam, 50),
		initialPageParam: 1,
		getNextPageParam: lastPage =>
			lastPage.pagination.page < lastPage.pagination.totalPages
				? lastPage.pagination.page + 1
				: undefined,
		enabled: Boolean(userId && conversationId),
	})
}
