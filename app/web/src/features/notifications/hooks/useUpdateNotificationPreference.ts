import { notificationsService } from '@/api/services/notifications.service'
import { queryKeys } from '@/config/query-cache.config'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useUpdateNotificationPreference() {
	const queryClient = useQueryClient()
	const userId = useCurrentUserId()
	return useMutation({
		mutationFn: notificationsService.updateNotificationPreference,
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: queryKeys.notifications.preferences(userId),
			})
		},
	})
}
