import type { Vacancy } from '@/types/vacancies.interface'
import type { CandidateResumeSummary } from '@/types/candidate.interface'
import type { Pagination } from '@/types/api.interface'

export type ApplicationStatus =
	| 'NEW'
	| 'VIEWED'
	| 'IN_REVIEW'
	| 'INTERVIEW'
	| 'OFFER'
	| 'HIRED'
	| 'REJECTED'
	| 'WITHDRAWN'

export interface Application {
	id: string
	vacancyId: string
	candidateId: string
	resumeId: string | null
	status: ApplicationStatus
	coverLetter: string | null
	candidateComment: string | null
	appliedAt: string
	viewedAt: string | null
	createdAt: string
	updatedAt: string
	resumeSnapshot?: Record<string, unknown> | null
}

export interface CreateApplicationInput {
	vacancyId: string
	resumeId?: string
	coverLetter?: string
	candidateComment?: string
}

export interface CandidateApplicationResult extends Application {
	canWithdraw: boolean
}

export interface CandidateApplication extends CandidateApplicationResult {
	vacancy: Pick<Vacancy, 'id' | 'title' | 'status' | 'employer'>
	resume: CandidateResumeSummary | null
}

export interface CandidateApplicationDetail extends CandidateApplicationResult {
	vacancy: Omit<Vacancy, 'employer'>
	resume: CandidateResumeSummary | null
	resumeSnapshot: Record<string, unknown> | null
}

export interface EmployerApplication extends Pick<
	Application,
	'id' | 'status' | 'appliedAt'
> {
	hidden: boolean
	allowedStatuses: EmployerStatus[]
	conversationId: string | null
	candidate: { firstName: string; lastName: string; email: string | null }
	vacancy: { id: string; title: string; employerId: string }
}

export type EmployerStatus = Exclude<ApplicationStatus, 'WITHDRAWN'>

export interface EmployerApplicationDetail extends Application {
	allowedStatuses: EmployerStatus[]
	employerComment: string | null
	candidate: {
		id: string
		firstName: string
		lastName: string
		email: string | null
		role: 'CANDIDATE'
	}
	vacancy: Vacancy
	resume: CandidateResumeSummary | null
	resumeSnapshot: Record<string, unknown> | null
}

export interface ApplicationListResponse<T> {
	items: T[]
	pagination: Pagination
}

export interface CandidateApplicationQuery {
	status?: ApplicationStatus
	vacancyId?: string
	page: number
	limit: number
	sort: 'createdAt' | 'appliedAt' | 'updatedAt'
	direction: 'asc' | 'desc'
}

export interface EmployerApplicationQuery {
	stage?: 'review' | 'completed'
	search?: string
	vacancyId?: string
	status?: ApplicationStatus
	page: number
	limit: number
	sort: 'createdAt' | 'appliedAt' | 'updatedAt' | 'status'
	direction: 'asc' | 'desc'
}

export interface ApplicationStatusInput {
	status: EmployerStatus
	comment?: string
}

export interface ApplicationHistoryEntry {
	id: string
	applicationId: string
	actorId: string | null
	actorRole: string
	fromStatus: ApplicationStatus | null
	toStatus: ApplicationStatus
	comment: string | null
	createdAt: string
	actor?: {
		id: string
		role: string
		firstName: string
		lastName: string
	} | null
}

export type Filters = Pick<
	EmployerApplicationQuery,
	'status' | 'stage' | 'search' | 'vacancyId'
>
