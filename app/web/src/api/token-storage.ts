import { authStore } from '@features/auth/store'

export const getAccessToken = () => authStore.getState().accessToken

export const saveAccessToken = (token: string) =>
	authStore.getState().setAccessToken(token)
