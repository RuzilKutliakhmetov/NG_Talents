import { normalizeApiError } from '@/api/api-error'
import { authStore } from '@features/auth/store'
import type { Notification } from '@/types/notifications.interface'
import { getNotificationHref } from '@features/notifications/helpers'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useDeleteNotification } from './useDeleteNotification'
import { useMarkAllNotificationsRead } from './useMarkAllNotificationsRead'
import { useMarkNotificationRead } from './useMarkNotificationRead'

interface NotificationActionOptions {
	onNavigate?: () => void
	onRead?: () => void
	onDelete?: () => void
	onReadAll?: () => void
}

function reportError(error: unknown) {
	toast.error(normalizeApiError(error).message)
}

export function useNotificationActions(
	options: NotificationActionOptions = {},
) {
	const router = useRouter()
	const role = authStore(state => state.user?.role)
	const markRead = useMarkNotificationRead()
	const markAllRead = useMarkAllNotificationsRead()
	const remove = useDeleteNotification()
	async function markAsRead(notification: Notification) {
		if (notification.readAt) return
		await markRead.mutateAsync(notification.id)
		options.onRead?.()
	}
	async function openNotification(notification: Notification) {
		try {
			await markAsRead(notification)
			options.onNavigate?.()
			router.push(getNotificationHref(notification, role))
		} catch (error) {
			reportError(error)
		}
	}
	async function deleteNotification(notification: Notification) {
		try {
			await remove.mutateAsync(notification.id)
			options.onDelete?.()
		} catch (error) {
			reportError(error)
		}
	}
	async function markAllAsRead() {
		try {
			await markAllRead.mutateAsync()
			options.onReadAll?.()
		} catch (error) {
			reportError(error)
		}
	}
	return {
		markAllAsRead,
		isMarkingAll: markAllRead.isPending,
		listProps: {
			deletingId: remove.isPending ? remove.variables : null,
			onOpen: openNotification,
			onMarkRead: (notification: Notification) =>
				markAsRead(notification).catch(reportError),
			onDelete: deleteNotification,
		},
	}
}
