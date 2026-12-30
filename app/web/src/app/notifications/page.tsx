import { USER_ROLES } from '@/constants/auth.constants'
import { AuthGuard } from '@features/auth/components'
import { NotificationsPage } from '@features/notifications/pages'

export default function NotificationsRoute() {
	return (
		<AuthGuard allowedRoles={USER_ROLES}>
			<NotificationsPage />
		</AuthGuard>
	)
}
