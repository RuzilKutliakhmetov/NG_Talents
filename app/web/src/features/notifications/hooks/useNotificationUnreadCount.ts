import { notificationsService } from '@/api/services/notifications.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useNotificationUnreadCount() {
	const userId = useCurrentUserId()
	return useQuery({
		queryKey: queryKeys.notifications.unreadCount(userId),
		queryFn: notificationsService.getNotificationUnreadCount,
		enabled: Boolean(userId),
	})
}
