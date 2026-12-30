import { notificationsService } from '@/api/services/notifications.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useNotificationPreferences() {
	const userId = useCurrentUserId()
	return useQuery({
		queryKey: queryKeys.notifications.preferences(userId),
		queryFn: notificationsService.getNotificationPreferences,
		enabled: Boolean(userId),
	})
}
