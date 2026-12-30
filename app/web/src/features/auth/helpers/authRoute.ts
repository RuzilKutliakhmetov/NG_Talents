export function authRoute(path: '/login' | '/register', search: string) {
	const returnTo = new URLSearchParams(search).get('returnTo')
	return returnTo ? path + '?returnTo=' + encodeURIComponent(returnTo) : path
}
