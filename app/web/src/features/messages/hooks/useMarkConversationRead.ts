import { messagesService } from '@/api/services/messages.service'
import { queryKeys } from '@/config/query-cache.config'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useMarkConversationRead(conversationId: string) {
	const queryClient = useQueryClient()
	const userId = useCurrentUserId()
	return useMutation({
		retry: false,
		mutationFn: () => messagesService.markConversationRead(conversationId),
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({
					queryKey: queryKeys.messages.lists(userId),
				}),
				queryClient.invalidateQueries({
					queryKey: queryKeys.messages.unreadCount(userId),
				}),
			])
		},
	})
}
