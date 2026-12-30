export const getContentType = () => ({
	'Content-type': 'application/json',
})

export const errorCatch = (error: unknown): string => {
	const response = (error as { response?: { data?: unknown } })?.response
	const data = response?.data
	const message =
		typeof data === 'string'
			? data
			: typeof data === 'object' && data !== null && 'message' in data
				? data.message
				: undefined

	const normalizedMessage =
		typeof message === 'string'
			? message
			: Array.isArray(message) && typeof message[0] === 'string'
				? message[0]
				: ''

	return (
		normalizedMessage ||
		(error instanceof Error ? error.message : 'Неизвестная ошибка')
	)
}
