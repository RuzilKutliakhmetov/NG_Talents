import type {
	actions,
	decisions,
	fields,
} from '@/constants/moderation.constants'
import type { PaginatedResponse } from '@/types/api.interface'
import type { ManagedVacancy } from '@/types/employer.interface'
import type { Entry } from '@/types/moderation-queue.interface'
import type { VacancyStatus } from '@/types/vacancies.interface'

export type VacancyModerationAction =
	| 'SUBMIT'
	| 'RETURN_FOR_REVISION'
	| 'UNPUBLISH'
	| 'RELEASE'
	| 'REASSIGN'
	| 'START_MODERATION'
	| 'APPROVE'
	| 'REJECT'
	| 'RESUBMIT'

export interface ModerationAuditEntry {
	id: string
	action: VacancyModerationAction
	fromStatus: VacancyStatus | null
	toStatus: VacancyStatus | null
	comment: string | null
	actor: {
		id: string
		role: 'ADMIN' | 'MODERATOR'
	}
	createdAt: string
}

export type ModerationAuditPage = PaginatedResponse<ModerationAuditEntry>

export interface ReviewVacancy
	extends ManagedVacancy, Pick<Entry, 'warnings' | 'group'> {
	employer: ManagedVacancy['employer'] & {
		active: number
		previouslyRejected: number
		inn: string
		verifiedAt: string | null
	}
	lastDecision: {
		createdAt: string
		roundId: string | null
		actor: {
			id: string
			firstName: string | null
			lastName: string | null
		} | null
	} | null
	availableActions: string[]
	previousIssues: {
		id: string
		quote: string
		comment: string
		resolved: boolean | null
	}[]
	round: {
		submittedAt: string
		number: number
		issues: {
			id: string
			field: string
			quote: string
			startOffset: number
			comment: string
			visibleToEmployer: boolean
		}[]
		id: string
		version: number
		answers: string[] | Record<string, never>
		leaseUntil: string | null
		assignedTo: {
			id: string
			firstName: string | null
			lastName: string | null
		} | null
		employerReply: string | null
		notes: { body: string; version: number }[]
	} | null
}

export interface ModerationQueueQuery {
	page: number
	limit: number
	status?: Extract<VacancyStatus, 'PENDING_MODERATION' | 'MODERATION'>
	search?: string
}

export interface AuditEvent {
	id: string
	vacancyId: string
	roundId: string | null
	action: keyof typeof actions
	actor: { firstName: string | null; lastName: string | null }
	createdAt: string
	vacancy: { title: string }
	comment: string | null
}

export interface Paged<T> {
	items: T[]
	meta: { total: number; totalPages: number; page: number; limit: number }
}

export type Decision = keyof typeof decisions

export interface RequestData {
	path: string
	fields?: Record<string, unknown>
	patch?: boolean
	skip?: boolean
}

export type Field = keyof typeof fields

export interface Counts {
	published: number
	returned: number
	rejected: number
}

export interface Board {
	today: string
	now: number
	first: number
	repeat: number
	metrics: Counts & { averageSeconds: number | null }
	daily: (Counts & { day: string })[]
	period: { from: string; to: string }
	oldest: {
		id: string
		title: string
		company: string
		group: 'FIRST' | 'REPEAT'
		submittedAt: string | null
	}[]
	recent: AuditEvent[]
}
