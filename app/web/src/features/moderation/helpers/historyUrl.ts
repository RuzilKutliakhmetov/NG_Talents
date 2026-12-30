export const historyUrl = (from: string, to: string, action = '') =>
	'/moderator/audit?' +
	new URLSearchParams({
		from,
		to,
		reviewsOnly: 'true',
		...(action ? { action } : {}),
	})
