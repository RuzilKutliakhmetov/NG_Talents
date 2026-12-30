import { authService } from '@/api/services/auth.service'
import axios from 'axios'

import {
	refreshAccessToken,
	resetSession,
	sessionKey,
} from '@/api/auth-session'
import { authStore } from '@features/auth/store'

export function watchSession(events: Window = window) {
	let attempt = 0
	async function restore() {
		const id = ++attempt
		try {
			await refreshAccessToken()
			if (id !== attempt) return
			const user = await authService.getCurrentUser()
			if (id === attempt && authStore.getState().accessToken)
				authStore.getState().setUser(user)
		} catch (error) {
			if (
				id === attempt &&
				!axios.isCancel(error) &&
				authStore.getState().status === 'loading'
			) {
				authStore.getState().setSessionError()
			}
		}
	}
	function onStorage(event: StorageEvent) {
		if (event.key !== sessionKey || !event.newValue) return
		attempt++
		const login = event.newValue.startsWith('login:')
		resetSession(login)
		if (login) void restore()
	}
	function online() {
		if (authStore.getState().status === 'error') {
			resetSession(true)
			void restore()
		}
	}
	events.addEventListener('storage', onStorage)
	events.addEventListener('online', online)
	if (authStore.getState().status === 'loading') void restore()
	return () => {
		attempt++
		events.removeEventListener('storage', onStorage)
		events.removeEventListener('online', online)
	}
}
