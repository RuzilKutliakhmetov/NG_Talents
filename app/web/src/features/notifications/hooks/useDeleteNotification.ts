import { notificationsService } from '@/api/services/notifications.service'
import { useMutation } from '@tanstack/react-query'
import { useInvalidateNotifications } from './useInvalidateNotifications'

export function useDeleteNotification() {
	const invalidate = useInvalidateNotifications()
	return useMutation({
		mutationFn: notificationsService.deleteNotification,
		onSuccess: invalidate,
	})
}
