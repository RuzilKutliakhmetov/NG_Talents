import { queryKeys } from '@/config/query-cache.config'
import { useQueryClient } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useInvalidateNotifications() {
	const queryClient = useQueryClient()
	const userId = useCurrentUserId()
	return async () => {
		await Promise.all([
			queryClient.invalidateQueries({
				queryKey: queryKeys.notifications.lists(userId),
			}),
			queryClient.invalidateQueries({
				queryKey: queryKeys.notifications.unreadCount(userId),
			}),
		])
	}
}
