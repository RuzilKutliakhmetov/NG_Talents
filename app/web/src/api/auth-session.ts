import { axiosClassic } from '@/api/axios'
import { getAccessToken, saveAccessToken } from '@/api/token-storage'
import { API_URL } from '@/config/api.config'
import { authStore } from '@features/auth/store'
import { queryClient } from '@/lib/QueryClient'
import type { AuthTokenResponse } from '@/types/auth.interface'

import axios from 'axios'
export const sessionKey = 'ng-talents:session'
export let generation = 0
let refreshRequest: Promise<string> | null = null

export function resetSession(loading = false) {
	generation++
	refreshRequest = null
	authStore.setState({
		accessToken: null,
		user: null,
		status: loading ? 'loading' : 'unauthenticated',
	})
	queryClient.clear()
}

export function announceSession(action: 'login' | 'logout') {
	try {
		localStorage.setItem(
			sessionKey,
			action + ':' + Date.now() + ':' + Math.random(),
		)
	} catch {
		// Storage can be disabled. Never persist credentials.
	}
}

export async function withSessionLock<T>(task: () => Promise<T>): Promise<T> {
	const expected = generation
	const run = () => {
		ensureCurrent(expected)
		return task()
	}
	return typeof navigator !== 'undefined' && navigator.locks
		? navigator.locks.request(sessionKey, run)
		: Promise.resolve().then(run)
}

export function ensureCurrent(expected: number) {
	if (generation !== expected) throw new axios.CanceledError('Session changed')
}

function sessionId(token: string): string {
	return JSON.parse(
		atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')),
	).sid
}

export async function rotateToken(): Promise<string> {
	const expected = generation
	const previous = getAccessToken()
	const refresh = () =>
		axiosClassic<AuthTokenResponse>({
			url: API_URL.auth('/refresh'),
			method: 'POST',
			timeout: 15000,
		})
	try {
		const { data } = await refresh().catch(async (error: unknown) => {
			if (
				!axios.isAxiosError(error) ||
				error.response?.status !== 409 ||
				error.response.data?.code !== 'AUTH_REFRESH_CONFLICT'
			)
				throw error
			await new Promise(resolve => setTimeout(resolve, 300))
			ensureCurrent(expected)
			return refresh()
		})
		ensureCurrent(expected)
		if (previous && sessionId(previous) !== sessionId(data.accessToken)) {
			resetSession()
			throw new axios.CanceledError('Session changed')
		}
		saveAccessToken(data.accessToken)
		return data.accessToken
	} catch (error) {
		if (
			expected === generation &&
			axios.isAxiosError(error) &&
			error.response?.status === 401
		)
			resetSession()
		throw error
	}
}

export function refreshAccessToken(): Promise<string> {
	if (!refreshRequest) {
		const expected = generation
		refreshRequest = withSessionLock(rotateToken).finally(() => {
			if (expected === generation) refreshRequest = null
		})
	}
	return refreshRequest
}
