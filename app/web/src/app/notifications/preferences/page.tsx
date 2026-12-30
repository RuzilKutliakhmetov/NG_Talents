import { USER_ROLES } from '@/constants/auth.constants'
import { AuthGuard } from '@features/auth/components'
import { NotificationPreferencesPage } from '@features/notifications/pages'

export default function NotificationPreferencesRoute() {
	return (
		<AuthGuard allowedRoles={USER_ROLES}>
			<NotificationPreferencesPage />
		</AuthGuard>
	)
}
