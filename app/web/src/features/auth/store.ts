import type { AuthState, UserRole } from '@/types/auth.interface'
import { create } from 'zustand'

export const roleRouteMap: Record<UserRole, string> = {
	CANDIDATE: '/candidate',
	EMPLOYER: '/employer',
	ADMIN: '/admin',
	MODERATOR: '/moderator',
}

export const authStore = create<AuthState>(set => ({
	accessToken: null,
	user: null,
	status: 'loading',
	setAccessToken: accessToken => set({ accessToken }),
	setUser: user => set({ user, status: 'authenticated' }),
	setUnauthenticated: () =>
		set({ accessToken: null, user: null, status: 'unauthenticated' }),
	setSessionError: () => set({ status: 'error' }),
	clearSession: () =>
		set({ accessToken: null, user: null, status: 'unauthenticated' }),
}))
