import type { AxiosRequestConfig } from 'axios'

export interface ApiError {
	statusCode?: number
	code?: string
	message: string
	messages: string[]
	timestamp?: string
	path?: string
}

export interface RetriableRequestConfig extends AxiosRequestConfig {
	_retry?: boolean
	_generation?: number
}

export interface ApiErrorResponse {
	statusCode: number
	code?: string
	message: string | string[]
	timestamp?: string
	path?: string
}

export interface Pagination {
	page: number
	limit: number
	total: number
	totalPages: number
}

export interface PaginatedResponse<T> {
	items: T[]
	meta: Pagination
}
