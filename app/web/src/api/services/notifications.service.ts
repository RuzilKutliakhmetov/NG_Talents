import type {
	Notification,
	NotificationListParams,
	NotificationPage,
	NotificationPreference,
	NotificationType,
} from '@/types/notifications.interface'
import { axiosWithAuth } from '@/api/api.interceptors'
import { API_URL } from '@/config/api.config'

class NotificationsService {
	public async getNotifications(
		params: NotificationListParams,
	): Promise<NotificationPage> {
		const { data } = await axiosWithAuth<NotificationPage>({
			url: API_URL.notifications(),
			method: 'GET',
			params,
		})
		return data
	}

	public async getNotificationUnreadCount(): Promise<number> {
		const { data } = await axiosWithAuth<{ count: number }>({
			url: API_URL.notifications('/unread-count'),
			method: 'GET',
		})
		return data.count
	}

	public async markNotificationRead(id: string): Promise<Notification> {
		const { data } = await axiosWithAuth<Notification>({
			url: API_URL.notifications(`/${encodeURIComponent(id)}/read`),
			method: 'PATCH',
		})
		return data
	}

	public async markAllNotificationsRead(): Promise<{
		updated: number
		unreadCount: number
	}> {
		const { data } = await axiosWithAuth<{
			updated: number
			unreadCount: number
		}>({ url: API_URL.notifications('/read-all'), method: 'PATCH' })
		return data
	}

	public async deleteNotification(id: string): Promise<void> {
		await axiosWithAuth({
			url: API_URL.notifications(`/${encodeURIComponent(id)}`),
			method: 'DELETE',
		})
	}

	public async getNotificationPreferences(): Promise<NotificationPreference[]> {
		const { data } = await axiosWithAuth<NotificationPreference[]>({
			url: API_URL.notifications('/preferences'),
			method: 'GET',
		})
		return data
	}

	public async updateNotificationPreference(input: {
		type: NotificationType
		enabled: boolean
	}): Promise<NotificationPreference> {
		const { data } = await axiosWithAuth<NotificationPreference>({
			url: API_URL.notifications('/preferences'),
			method: 'PATCH',
			data: input,
		})
		return data
	}
}
export const notificationsService = new NotificationsService()
