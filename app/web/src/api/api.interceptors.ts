import type { RetriableRequestConfig } from "@/types/api.interface";
import {
	ensureCurrent,
	generation,
	refreshAccessToken,
	resetSession,
} from '@/api/auth-session'
import { axiosClassic, axiosWithAuth } from '@/api/axios'
import { getAccessToken } from '@/api/token-storage'
import { API_URL } from '@/config/api.config'
import { authStore } from '@features/auth/store'
import type { InternalAxiosRequestConfig } from 'axios';
import axios from 'axios'
export { axiosClassic, axiosWithAuth }

function attachAccessToken(config: InternalAxiosRequestConfig): void {
	const accessToken = getAccessToken()

	if (accessToken) {
		config.headers.set('Authorization', `Bearer ${accessToken}`)
	} else {
		config.headers.delete('Authorization')
	}
}

for (const client of [axiosWithAuth, axiosClassic]) {
	client.interceptors.request.use(
		config => {
			const request = config as RetriableRequestConfig
			request._generation ??= generation
			ensureCurrent(request._generation)
			if (client === axiosWithAuth) attachAccessToken(config)
			return config
		},
		error => {
			throw error
		},
		{ synchronous: true },
	)

	client.interceptors.response.use(
		response => {
			const expected = (response.config as RetriableRequestConfig)._generation
			if (expected !== undefined) ensureCurrent(expected)
			return response
		},
		async (error: unknown) => {
			if (client === axiosClassic || !axios.isAxiosError(error)) throw error
			const request = error.config as RetriableRequestConfig | undefined
			if (
				error.response?.status !== 401 ||
				!request ||
				request._generation !== generation ||
				request.url?.startsWith(API_URL.auth('/logout'))
			)
				throw error
			const current = authStore.getState()
			if (current.status === 'unauthenticated') throw error
			const stale =
				current.accessToken &&
				request.headers?.Authorization !== 'Bearer ' + current.accessToken
			if (request._retry) {
				if (!stale) resetSession()
				throw error
			}
			request._retry = true
			if (!stale) await refreshAccessToken()
			ensureCurrent(request._generation)
			return axiosWithAuth(request)
		},
	)
}
