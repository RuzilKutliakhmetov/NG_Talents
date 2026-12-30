import { notificationsService } from '@/api/services/notifications.service'
import { useMutation } from '@tanstack/react-query'
import { useInvalidateNotifications } from './useInvalidateNotifications'

export function useMarkNotificationRead() {
	const invalidate = useInvalidateNotifications()
	return useMutation({
		mutationFn: notificationsService.markNotificationRead,
		onSuccess: invalidate,
	})
}
