import type {
	CertificationType,
	EmploymentType,
	RequirementType,
	VacancyRegion,
	WorkFormat,
} from '@/types/vacancies.interface'

export const EMPLOYMENT_TYPES: EmploymentType[] = [
	'SHIFT',
	'PERMANENT',
	'PROJECT',
	'PART_TIME',
	'TEMPORARY',
]

export const VACANCY_REGIONS: VacancyRegion[] = [
	'BASHKORTOSTAN',
	'KHMAO',
	'YANAO',
	'TATARSTAN',
	'OTHER',
]

export const WORK_FORMATS: WorkFormat[] = ['ONSITE', 'HYBRID', 'REMOTE']

export const CERTIFICATION_TYPES: CertificationType[] = [
	'A1',
	'B1_1',
	'ELECTRICAL_SAFETY',
	'NAKS',
	'OTHER',
]

export const REQUIREMENT_TYPES: RequirementType[] = [
	'EXPERIENCE',
	'EDUCATION',
	'CERTIFICATE',
	'LICENSE',
	'SAFETY',
	'SKILL',
	'OTHER',
]
