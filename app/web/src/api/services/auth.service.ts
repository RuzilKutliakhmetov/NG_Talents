import type {
	LoginInput,
	RegisterInput,
	ApiUser,
	AuthTokenResponse,
} from '@/types/auth.interface'
import { axiosClassic, axiosWithAuth } from '@/api/api.interceptors'
import {
	announceSession,
	resetSession,
	rotateToken,
	withSessionLock,
} from '@/api/auth-session'
import { getAccessToken, saveAccessToken } from '@/api/token-storage'
import { API_URL } from '@/config/api.config'
import { authStore } from '@features/auth/store'

import axios from 'axios'

class AuthService {
	public async getCurrentUser(): Promise<ApiUser> {
		const { data } = await axiosWithAuth<ApiUser>({
			url: API_URL.auth('/me'),
			method: 'GET',
		})
		return data
	}

	public async register(input: RegisterInput): Promise<ApiUser> {
		const { data } = await axiosClassic<ApiUser>({
			url: API_URL.auth('/register'),
			method: 'POST',
			data: input,
		})
		return data
	}

	public async login(input: LoginInput): Promise<ApiUser> {
		const token = await withSessionLock(async () => {
			const { data } = await axiosClassic<AuthTokenResponse>({
				url: API_URL.auth('/login'),
				method: 'POST',
				data: input,
				timeout: 15000,
			})
			resetSession(true)
			saveAccessToken(data.accessToken)
			announceSession('login')
			return data.accessToken
		})
		try {
			const user = await this.getCurrentUser()
			if (getAccessToken() !== token)
				throw new axios.CanceledError('Session changed')
			authStore.getState().setUser(user)
			return user
		} catch (error) {
			if (getAccessToken() === token) resetSession()
			throw error
		}
	}

	public async logout() {
		return this.endSession(API_URL.auth('/logout'))
	}

	public async logoutAll() {
		return this.endSession(API_URL.auth('/logout-all'))
	}
	private endSession(route: string) {
		return withSessionLock(async () => {
			const send = () =>
				axiosWithAuth({ url: route, method: 'POST', timeout: 15000 })
			try {
				await send()
			} catch (error) {
				if (!axios.isAxiosError(error) || error.response?.status !== 401)
					throw error
				await rotateToken()
				await send()
			}
			resetSession()
			announceSession('logout')
		})
	}
}

export const authService = new AuthService()
