export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? ''

const joinPaths = (...segments: string[]) => {
	const path = segments
		.filter(Boolean)
		.join('/')
		.replace(/^\/+|\/+$/g, '')

	return path ? `/${path}` : '/'
}

export const PUBLIC_URL = {
	root: (url = '') => joinPaths(url),
	home: () => PUBLIC_URL.root('/'),
	login: () => PUBLIC_URL.root('/login'),
	register: () => PUBLIC_URL.root('/register'),
	dashboard: () => PUBLIC_URL.root('/dashboard'),
	admin: () => PUBLIC_URL.root('/admin'),
	candidate: () => PUBLIC_URL.root('/candidate'),
	employerCabinet: () => PUBLIC_URL.root('/employer'),
	moderator: () => PUBLIC_URL.root('/moderator'),
	vacancies: () => PUBLIC_URL.root('/vacancies'),
	vacancy: (id: string) =>
		joinPaths(PUBLIC_URL.vacancies(), encodeURIComponent(id)),
	apply: (id: string) => joinPaths(PUBLIC_URL.vacancy(id), 'apply'),
	employers: () => PUBLIC_URL.root('/employers'),
	employer: (id: string) =>
		joinPaths(PUBLIC_URL.employers(), encodeURIComponent(id)),
	notifications: () => PUBLIC_URL.root('/notifications'),
	notificationPreferences: () =>
		joinPaths(PUBLIC_URL.notifications(), 'preferences'),
}

export const CANDIDATE_URL = {
	root: () => PUBLIC_URL.candidate(),
	profile: () => joinPaths(CANDIDATE_URL.root(), 'profile'),
	favorites: () => joinPaths(CANDIDATE_URL.root(), 'favorites'),
	history: () => joinPaths(CANDIDATE_URL.root(), 'history'),
	invitations: () => joinPaths(CANDIDATE_URL.root(), 'invitations'),
	resumes: () => joinPaths(CANDIDATE_URL.root(), 'resumes'),
	newResume: () => joinPaths(CANDIDATE_URL.resumes(), 'new'),
	resume: (id: string) =>
		joinPaths(CANDIDATE_URL.resumes(), encodeURIComponent(id)),
	applications: () => joinPaths(CANDIDATE_URL.root(), 'applications'),
	application: (id: string) =>
		joinPaths(CANDIDATE_URL.applications(), encodeURIComponent(id)),
	calendar: () => joinPaths(CANDIDATE_URL.root(), 'calendar'),
	messages: () => joinPaths(CANDIDATE_URL.root(), 'messages'),
	conversation: (id: string) =>
		joinPaths(CANDIDATE_URL.messages(), encodeURIComponent(id)),
}

export const EMPLOYER_URL = {
	root: () => PUBLIC_URL.employerCabinet(),
	company: () => joinPaths(EMPLOYER_URL.root(), 'company'),
	vacancies: () => joinPaths(EMPLOYER_URL.root(), 'vacancies'),
	newVacancy: () => joinPaths(EMPLOYER_URL.vacancies(), 'new'),
	vacancy: (id: string) =>
		joinPaths(EMPLOYER_URL.vacancies(), encodeURIComponent(id)),
	applications: () => joinPaths(EMPLOYER_URL.root(), 'applications'),
	application: (id: string) =>
		joinPaths(EMPLOYER_URL.applications(), encodeURIComponent(id)),
	messages: () => joinPaths(EMPLOYER_URL.root(), 'messages'),
	conversation: (id: string) =>
		joinPaths(EMPLOYER_URL.messages(), encodeURIComponent(id)),
	editVacancy: (id: string) => joinPaths(EMPLOYER_URL.vacancy(id), 'edit'),
}

export const MODERATOR_URL = {
	root: () => PUBLIC_URL.moderator(),
	inbox: () => joinPaths(MODERATOR_URL.root(), 'inbox'),
	audit: () => joinPaths(MODERATOR_URL.root(), 'audit'),
	settings: () => joinPaths(MODERATOR_URL.root(), 'settings'),
	employers: () => joinPaths(MODERATOR_URL.root(), 'employers'),
	employer: (id: string) =>
		joinPaths(MODERATOR_URL.employers(), encodeURIComponent(id)),
}
