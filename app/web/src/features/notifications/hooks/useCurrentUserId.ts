import { authStore } from '@features/auth/store'

export function useCurrentUserId() {
	return authStore(state => state.user?.id ?? null)
}
