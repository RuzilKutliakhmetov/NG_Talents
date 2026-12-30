import { getLoginRedirectRoute } from '@features/applications/helpers'
import { authStore } from '@features/auth/store'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export function useGuestRedirect() {
	const router = useRouter()
	const status = authStore(state => state.status)
	const role = authStore(state => state.user?.role)
	useEffect(() => {
		if (status === 'authenticated' && role)
			router.replace(getLoginRedirectRoute(role, window.location.search))
	}, [status, role, router])
	return status
}
