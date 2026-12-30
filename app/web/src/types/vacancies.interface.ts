import type { EmployerSummary } from '@/types/employer.interface'
import type { PaginatedResponse } from '@/types/api.interface'

export type VacancyStatus =
	| 'UNPUBLISHED'
	| 'DRAFT'
	| 'PENDING_MODERATION'
	| 'MODERATION'
	| 'PUBLISHED'
	| 'PAUSED'
	| 'CLOSED'
	| 'REJECTED'
	| 'ARCHIVED'

export type EmploymentType =
	'SHIFT' | 'PERMANENT' | 'PROJECT' | 'PART_TIME' | 'TEMPORARY'

export type WorkFormat = 'ONSITE' | 'HYBRID' | 'REMOTE'

export type VacancyRegion =
	'BASHKORTOSTAN' | 'KHMAO' | 'YANAO' | 'TATARSTAN' | 'OTHER'

export type CertificationType =
	'A1' | 'B1_1' | 'ELECTRICAL_SAFETY' | 'NAKS' | 'OTHER'

export type RequirementType =
	| 'EXPERIENCE'
	| 'EDUCATION'
	| 'CERTIFICATE'
	| 'LICENSE'
	| 'SAFETY'
	| 'SKILL'
	| 'OTHER'

export interface VacancyRequirement {
	id: string
	vacancyId: string
	type: RequirementType
	name: string
	description: string | null
	required: boolean
	sortOrder: number
	createdAt: string
}

export interface VacancyCertification {
	id: string
	vacancyId: string
	type: CertificationType
	name: string | null
	required: boolean
	createdAt: string
}

export interface Vacancy {
	id: string
	employerId: string
	createdById: string
	updatedById: string | null
	title: string
	slug: string | null
	description: string
	responsibilities: string | null
	requirementsText: string | null
	conditions: string | null
	salaryMin: number | null
	salaryMax: number | null
	currency: string
	salaryGross: boolean | null
	employmentType: EmploymentType
	workFormat: WorkFormat
	locationRegion: VacancyRegion
	locationCity: string | null
	locationAddress: string | null
	schedule: string | null
	housingProvided: boolean
	flightProvided: boolean
	travelProvided: boolean
	medicalInsurance: boolean
	status?: VacancyStatus
	moderationComment?: string | null
	publishedAt: string | null
	closedAt: string | null
	expiresAt: string | null
	viewsCount: number
	createdAt: string
	updatedAt: string
	employer: EmployerSummary
	requirements: VacancyRequirement[]
	certifications: VacancyCertification[]
}

export interface Job extends Pick<
	PublicVacancy,
	| 'id'
	| 'title'
	| 'salaryMin'
	| 'salaryMax'
	| 'currency'
	| 'locationCity'
	| 'workFormat'
> {
	employer: { shortName: string | null; legalName: string }
}

export type PublicVacancy = Omit<Vacancy, 'status' | 'moderationComment'>

export type VacancySort = 'createdAt' | 'salaryMin' | 'salaryMax'

export type SortDirection = 'asc' | 'desc'

export interface VacancyListParams {
	title?: string
	employmentType?: EmploymentType
	locationRegion?: VacancyRegion
	locationCity?: string
	workFormat?: WorkFormat
	salaryMin?: number
	salaryMax?: number
	certification?: CertificationType
	page: number
	limit: number
	sort: VacancySort
	direction: SortDirection
}

export type VacancyListResponse = PaginatedResponse<PublicVacancy>

export interface VacancySearchParams {
	[key: string]: string | string[] | undefined
}
