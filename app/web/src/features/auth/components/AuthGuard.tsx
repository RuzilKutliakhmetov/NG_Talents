'use client'

import type { UserRole } from '@/types/auth.interface'
import { authStore, roleRouteMap } from '@features/auth/store'
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { useEffect } from 'react'

interface AuthGuardProps {
	children: ReactNode
	redirectTo?: string
	requiredRole?: UserRole
	allowedRoles?: readonly UserRole[]
}

export function AuthGuard({
	children,
	redirectTo = '/login',
	requiredRole,
	allowedRoles,
}: AuthGuardProps) {
	const router = useRouter()

	const status = authStore(state => state.status)
	const role = authStore(state => state.user?.role)
	const denied =
		role &&
		((requiredRole && role !== requiredRole) ||
			(allowedRoles && !allowedRoles.includes(role)))
	const redirect =
		status === 'unauthenticated'
			? redirectTo
			: status === 'authenticated' && role && denied
				? roleRouteMap[role]
				: null

	useEffect(() => {
		if (redirect !== null) router.replace(redirect)
	}, [redirect, router])

	if (status === 'loading') {
		return (
			<main className='flex min-h-screen items-center justify-center text-muted-foreground'>
				Проверка сессии...
			</main>
		)
	}

	if (redirect !== null) {
		return null
	}

	if (status === 'error') {
		if (!requiredRole && !allowedRoles) return <>{children}</>
		return (
			<main className='flex min-h-screen items-center justify-center text-muted-foreground'>
				Не удалось проверить сессию. Обновите страницу или войдите снова.
			</main>
		)
	}

	return role ? children : null
}
