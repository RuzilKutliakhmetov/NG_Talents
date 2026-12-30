import { notificationsService } from '@/api/services/notifications.service'
import { useMutation } from '@tanstack/react-query'
import { useInvalidateNotifications } from './useInvalidateNotifications'

export function useMarkAllNotificationsRead() {
	const invalidate = useInvalidateNotifications()
	return useMutation({
		mutationFn: notificationsService.markAllNotificationsRead,
		onSuccess: invalidate,
	})
}
