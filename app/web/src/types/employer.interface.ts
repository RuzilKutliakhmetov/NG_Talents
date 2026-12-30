import type {
	Vacancy,
	VacancyStatus,
	CertificationType,
	EmploymentType,
	WorkFormat,
	VacancyRegion,
} from '@/types/vacancies.interface'
import type { PaginatedResponse } from '@/types/api.interface'
import type { z } from 'zod'
import type {
	companySchema,
	vacancyFormSchema,
} from '@features/employer/schemas'

export type VerificationStatus =
	'NOT_VERIFIED' | 'PENDING' | 'VERIFIED' | 'REQUIRES_ATTENTION' | 'REJECTED'

export interface EmployerSummary {
	id: string
	legalName: string
	shortName: string | null
}

export interface Employer extends EmployerSummary {
	inn: string
	description: string | null
	website: string | null
	email: string | null
	phone: string | null
	address: string | null
	ogrn: string | null
	kpp: string | null
	legalAddress: string | null
	logoStorageKey: string | null
	verificationStatus: VerificationStatus
	verifiedAt: string | null
	verifiedById: string | null
	dadataData: Record<string, unknown> | null
	createdAt: string
	updatedAt: string
}

export interface PublicCompany {
	vacanciesCount: number
	shortName: string | null
	legalName: string
	description: string | null
	website: string | null
	vacancies: {
		id: string
		title: string
		city: string | null
		employmentType: string
		workFormat: string
		salaryMin: number | null
		salaryMax: number | null
		salaryCurrency: string
	}[]
}

export interface Metrics {
	count: number
	interviews: number
	hours: number | null
}

export interface Overview {
	company: string
	active: number
	drafts: number
	interviewCount: number
	current: Metrics
	previous: Metrics
	daily: { date: string; count: number }[]
	next: {
		id: string
		candidate: { firstName: string; lastName: string }
		vacancy: { title: string }
	}[]
	vacancies: {
		id: string
		title: string
		status: ManagedVacancy['status']
		updatedAt: string
		total: number
		fresh: number
	}[]
}

export interface EmployerCompany {
	id: string
	inn: string
	legalName: string
	shortName: string | null
	description: string | null
	website: string | null
	email: string | null
	phone: string | null
	address: string | null
	ogrn: string | null
	kpp: string | null
	legalAddress: string | null
	logoStorageKey: string | null
	verificationStatus: string
	verifiedAt: string | null
	verifiedById: string | null
	dadataData: Record<string, unknown> | null
	createdAt: string
	updatedAt: string
}

export type EmployerCompanyCreateInput = Pick<
	EmployerCompany,
	'inn' | 'legalName'
> &
	Partial<
		Pick<
			EmployerCompany,
			'shortName' | 'description' | 'website' | 'email' | 'phone' | 'address'
		>
	>

export type EmployerCompanyUpdateInput = Partial<
	Omit<EmployerCompanyCreateInput, 'inn'>
>

export interface ManagedVacancy extends Vacancy {
	feedback?: {
		action: 'APPROVE' | 'REJECT' | 'RETURN_FOR_REVISION' | 'UNPUBLISH'
		round: number | null
		decidedAt: string
		comment: string | null
		reasons: { code: string; label: string }[]
		issues: { field: string; quote: string; comment: string }[]
	} | null
	status: VacancyStatus
	moderationComment?: string | null
	createdBy?: {
		id: string
		email?: string
		firstName: string
		lastName: string
	}
}

export type ManagedVacancyList = PaginatedResponse<ManagedVacancy>

export interface VacancyManagementQuery {
	page: number
	limit: number
	sort: 'createdAt' | 'salaryMin' | 'salaryMax'
	direction: 'asc' | 'desc'
	status?: VacancyStatus
}

export interface VacancyRequirementInput {
	text: string
	isRequired?: boolean
	sortOrder?: number
}

export interface VacancyCertificationInput {
	type: CertificationType
	name?: string
	isRequired?: boolean
}

export interface VacancyWriteInput {
	title: string
	description: string
	salaryMin?: number
	salaryMax?: number
	salaryCurrency?: string
	salaryGross?: boolean
	employmentType: EmploymentType
	workFormat?: WorkFormat
	locationRegion: VacancyRegion
	locationCity?: string
	locationAddress?: string
	schedule?: string
	requirements?: string
	conditions?: string
	housingProvided?: boolean
	travelProvided?: boolean
	medicalInsurance?: boolean
	requirementsList?: VacancyRequirementInput[]
	certifications?: VacancyCertificationInput[]
}

export type VacancyWriteUpdateInput = Partial<VacancyWriteInput>

export type VacancyStatusAction =
	'submit' | 'pause' | 'resume' | 'close' | 'archive'

export type CompanyFormValues = z.infer<typeof companySchema>

export type VacancyFormInput = z.input<typeof vacancyFormSchema>

export type VacancyFormOutput = z.output<typeof vacancyFormSchema>
