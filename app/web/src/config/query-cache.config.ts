import type {
	CandidateApplicationQuery,
	EmployerApplicationQuery,
	Filters,
} from '@/types/applications.interface'
import type { VacancyManagementQuery } from '@/types/employer.interface'
import type { ConversationListParams } from '@/types/messages.interface'
import type { ModerationQueueQuery } from '@/types/moderation.interface'
import type { NotificationListParams } from '@/types/notifications.interface'
import type { VacancyListParams } from '@/types/vacancies.interface'

export const CACHE_TIMES = {
	REALTIME: {
		staleTime: 0,
		gcTime: 1000 * 60,
	},

	SHORT: {
		staleTime: 1000 * 60 * 5,
		gcTime: 1000 * 60 * 10,
	},

	MEDIUM: {
		staleTime: 1000 * 60 * 30,
		gcTime: 1000 * 60 * 60,
	},

	LONG: {
		staleTime: 1000 * 60 * 60,
		gcTime: 1000 * 60 * 60 * 2,
	},

	STATIC: {
		staleTime: Infinity,
		gcTime: 1000 * 60 * 60 * 24,
	},
} as const

export const QUERY_DEFAULTS = {
	queries: {
		refetchOnWindowFocus: false,
		retry: (failureCount: number, error: unknown) => {
			if ((error as { code?: string })?.code === 'ERR_CANCELED') return false
			const status = (error as { response?: { status?: number } })?.response
				?.status
			if (status !== undefined && status >= 400 && status < 500) {
				return false
			}
			return failureCount < 3
		},
		retryDelay: (attemptIndex: number) =>
			Math.min(1000 * 2 ** attemptIndex, 30000),
		...CACHE_TIMES.SHORT,
	},
	mutations: {
		retry: 1,
		retryDelay: 1000,
	},
} as const

export const queryKeys = {
	auth: {
		all: ['auth'] as const,
		profile: () => [...queryKeys.auth.all, 'profile'] as const,
	},
	vacancies: {
		all: ['vacancies'] as const,
		lists: () => [...queryKeys.vacancies.all, 'list'] as const,
		list: (params: VacancyListParams) =>
			[...queryKeys.vacancies.lists(), params] as const,
		detail: (id: string) => [...queryKeys.vacancies.all, 'detail', id] as const,
		highlights: () => [...queryKeys.vacancies.all, 'highlights'] as const,
	},
	publicEmployer: {
		all: ['public-employer'] as const,
		detail: (id: string) => [...queryKeys.publicEmployer.all, id] as const,
	},
	applications: {
		all: ['applications'] as const,
		candidate: ['applications', 'candidate'] as const,
		candidateLists: ['applications', 'candidate', 'list'] as const,
		candidateList: (query: CandidateApplicationQuery) =>
			[...queryKeys.applications.all, 'candidate', 'list', query] as const,
		candidateDetail: (id: string) =>
			[...queryKeys.applications.all, 'candidate', 'detail', id] as const,
		candidateHistory: (id: string) =>
			[...queryKeys.applications.all, 'candidate', 'history', id] as const,
		resumes: ['applications', 'candidate', 'resumes'] as const,
		employerLists: (employerId: string) =>
			[...queryKeys.applications.all, 'employer', employerId, 'list'] as const,
		employerList: (employerId: string, query: EmployerApplicationQuery) =>
			[
				...queryKeys.applications.all,
				'employer',
				employerId,
				'list',
				query,
			] as const,
		employerDetail: (employerId: string, applicationId: string) =>
			[
				...queryKeys.applications.all,
				'employer',
				employerId,
				'detail',
				applicationId,
			] as const,
		employerResume: (id: string, applicationId: string) =>
			[
				...queryKeys.applications.employerDetail(id, applicationId),
				'resume',
			] as const,
		employerInfinite: (id: string, filters: Filters, list: boolean) =>
			[
				...queryKeys.applications.employerLists(id),
				'infinite',
				filters,
				list,
			] as const,
		employerHistory: (employerId: string, applicationId: string) =>
			[
				...queryKeys.applications.all,
				'employer',
				employerId,
				'history',
				applicationId,
			] as const,
	},
	candidate: {
		all: ['candidate'] as const,
		favorites: ['candidate', 'favorites'] as const,
		history: ['candidate', 'history'] as const,
		savedSearches: ['candidate', 'saved-searches'] as const,
		completeness: (
			userId: string | null,
			...resumeId: [string | undefined] | []
		) =>
			[
				...queryKeys.candidate.all,
				userId,
				'completeness',
				...resumeId,
			] as const,
		recommendations: (userId: string | null | undefined) =>
			[...queryKeys.candidate.all, userId, 'recommendations'] as const,
		statistics: (
			userId: string | undefined,
			id: string,
			days: string,
			from: string,
			to: string,
		) => ['statistics', userId, id, days, from, to] as const,
		recommendationList: (userId: string, resumeId: string, hidden: boolean) =>
			[
				...queryKeys.candidate.recommendations(userId),
				resumeId,
				hidden,
			] as const,
		match: (userId: string | undefined, id: string) =>
			[...queryKeys.candidate.recommendations(userId), 'match', id] as const,
		calendar: (userId?: string) =>
			[...queryKeys.candidate.all, userId, 'calendar', 'interviews'] as const,
		profile: (userId: string | null) =>
			[...queryKeys.candidate.all, userId, 'profile'] as const,
		resumes: (userId: string | null) =>
			[...queryKeys.candidate.all, userId, 'resumes'] as const,
		resume: (userId: string | null, id: string) =>
			[...queryKeys.candidate.resumes(userId), id] as const,
	},
	employer: {
		all: ['employer'] as const,
		scope: (id: string) => [...queryKeys.employer.all, id] as const,
		vacancyLists: (id: string) =>
			[...queryKeys.employer.scope(id), 'vacancies'] as const,
		dashboard: (
			id: string | null | undefined,
			...filters: [] | [number | string, string]
		) => [...queryKeys.employer.all, id, 'dashboard', ...filters] as const,
		boardOptions: (id: string | null | undefined) =>
			[...queryKeys.employer.all, id, 'vacancies', 'board-options'] as const,
		company: (id: string | null) =>
			[...queryKeys.employer.all, 'company', id] as const,
		vacancies: (employerId: string | null, query: VacancyManagementQuery) =>
			[...queryKeys.employer.all, employerId, 'vacancies', query] as const,
		vacancy: (employerId: string | null, vacancyId: string) =>
			[...queryKeys.employer.all, employerId, 'vacancy', vacancyId] as const,
	},
	moderation: {
		all: ['moderation'] as const,
		round: (id: string, roundId: string | null) =>
			[...queryKeys.moderation.all, 'round', id, roundId] as const,
		neighbors: (id: string, params: string, status: string) =>
			[...queryKeys.moderation.all, 'neighbors', id, params, status] as const,
		versions: (
			actor: string | undefined,
			id: string,
			...params:
				| [string | undefined, number]
				| [{ base: number; target: number } | null]
		) =>
			[...queryKeys.moderation.all, 'versions', actor, id, ...params] as const,
		rules: () => [...queryKeys.moderation.all, 'rules'] as const,
		details: ['moderation', 'detail'] as const,
		detail: (actor: string | undefined, id: string) =>
			[...queryKeys.moderation.details, actor, id] as const,
		workspace: (actor: string | undefined, params: string) =>
			[...queryKeys.moderation.all, 'workspace', actor, params] as const,
		section: (resource: string, actor: string | undefined, params: string) =>
			[
				...queryKeys.moderation.all,
				'sections',
				resource,
				actor,
				params,
			] as const,
		capabilities: (actor?: string) =>
			[...queryKeys.moderation.all, 'capabilities', actor] as const,
		queue: (query: ModerationQueueQuery) =>
			[...queryKeys.moderation.all, 'queue', query] as const,
		audit: (vacancyId: string) =>
			[
				...queryKeys.moderation.all,
				'audit',
				vacancyId,
				{ page: 1, limit: 20 },
			] as const,
	},
	messages: {
		all: ['messages'] as const,
		user: (userId: string | null) =>
			[...queryKeys.messages.all, userId] as const,
		templates: (userId: string | null) =>
			[...queryKeys.messages.all, userId, 'templates'] as const,
		lists: (userId: string | null) =>
			[...queryKeys.messages.all, userId, 'conversations'] as const,
		list: (userId: string | null, params: ConversationListParams) =>
			[...queryKeys.messages.lists(userId), params] as const,
		detail: (userId: string | null, conversationId: string) =>
			[
				...queryKeys.messages.all,
				userId,
				'conversation',
				conversationId,
			] as const,
		messages: (userId: string | null, conversationId: string) =>
			[
				...queryKeys.messages.all,
				userId,
				'conversation',
				conversationId,
				'history',
			] as const,
		unreadCount: (userId: string | null) =>
			[...queryKeys.messages.all, userId, 'unread-count'] as const,
	},
	notifications: {
		all: ['notifications'] as const,
		user: (userId: string | null) =>
			[...queryKeys.notifications.all, userId] as const,
		lists: (userId: string | null) =>
			[...queryKeys.notifications.all, userId, 'list'] as const,
		list: (userId: string | null, params: NotificationListParams) =>
			[...queryKeys.notifications.lists(userId), params] as const,
		unreadCount: (userId: string | null) =>
			[...queryKeys.notifications.all, userId, 'unread-count'] as const,
		preferences: (userId: string | null) =>
			[...queryKeys.notifications.all, userId, 'preferences'] as const,
	},
} as const
