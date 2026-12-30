const isProd = process.env.NODE_ENV === 'production'

const normalizeUrl = (url = '') => url.replace(/\/+$/, '')
const stripApiSuffix = (url = '') =>
	normalizeUrl(url).replace(/\/api(?:\/v\d+)?$/, '')

const envApiUrl = process.env.NEXT_PUBLIC_API_URL
const envApiUrlProd = process.env.NEXT_PUBLIC_API_URL_PROD
const envServerUrl = process.env.NEXT_PUBLIC_SERVER_URL
const envServerUrlProd = process.env.NEXT_PUBLIC_SERVER_URL_PROD

const apiUrl = isProd ? envApiUrlProd || envApiUrl : envApiUrl
const serverUrl = isProd ? envServerUrlProd || envServerUrl : envServerUrl

export const API_BASE_URL = normalizeUrl(apiUrl || '/api')
export const SERVER_URL = normalizeUrl(
	serverUrl || stripApiSuffix(API_BASE_URL),
)

export const API_URL = {
	root: (url = '') => `${API_BASE_URL}${url}`,
	auth: (url = '') => API_URL.root(`/auth${url}`),
	vacancies: (url = '') => API_URL.root(`/vacancies${url}`),
	candidate: (url = '') => API_URL.root(`/candidate${url}`),
	applications: (url = '') => API_URL.root(`/applications${url}`),
	employer: (url = '') => API_URL.root(`/employer${url}`),
	publicEmployers: (url = '') => API_URL.root(`/public/employers${url}`),
	notifications: (url = '') => API_URL.root(`/notifications${url}`),
	moderation: (url = '') => API_URL.root(`/moderation${url}`),
	messages: (url = '') => API_URL.root(`/messages${url}`),
}

export const SERVER_ASSETS_URL = SERVER_URL || stripApiSuffix(API_BASE_URL)
