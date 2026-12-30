import { notificationsService } from '@/api/services/notifications.service'
import { queryKeys } from '@/config/query-cache.config'
import type { NotificationListParams } from '@/types/notifications.interface'
import { useQuery } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useNotifications(params: NotificationListParams) {
	const userId = useCurrentUserId()
	return useQuery({
		queryKey: queryKeys.notifications.list(userId, params),
		refetchOnWindowFocus: true,
		refetchInterval: 30000,
		staleTime: 0,
		queryFn: () => notificationsService.getNotifications(params),
		enabled: Boolean(userId),
	})
}
