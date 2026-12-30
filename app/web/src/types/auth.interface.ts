import type { USER_ROLES } from '@/constants/auth.constants'
import type { loginSchema, registerSchema } from '@features/auth/schemas'
import type { z } from 'zod'

export type UserRole = (typeof USER_ROLES)[number]

export type UserStatus = 'ACTIVE' | 'BLOCKED' | 'DELETED'

export interface ApiUser {
	id: string
	employerId: string | null
	email: string
	phone: string | null
	firstName: string
	lastName: string
	middleName: string | null
	role: UserRole
	status: UserStatus
	telegramId: string | null
	telegramUsername: string | null
	emailVerifiedAt: string | null
	phoneVerifiedAt: string | null
	lastLoginAt: string | null
	createdAt: string
	updatedAt: string
}

export interface AuthTokenResponse {
	accessToken: string
}

export interface LoginInput {
	email: string
	password: string
}

export interface RegisterInput extends LoginInput {
	role: 'CANDIDATE' | 'EMPLOYER'
	firstName: string
	lastName: string
	middleName?: string
	phone?: string
}

export type SessionStatus =
	| 'loading'
	| 'authenticated'
	| 'unauthenticated'
	| 'error'

export interface AuthState {
	accessToken: string | null
	user: ApiUser | null
	status: SessionStatus
	setAccessToken: (accessToken: string) => void
	setUser: (user: ApiUser) => void
	setUnauthenticated: () => void
	setSessionError: () => void
	clearSession: () => void
}

export type LoginFormValues = z.infer<typeof loginSchema>

export type RegisterFormValues = z.infer<typeof registerSchema>
