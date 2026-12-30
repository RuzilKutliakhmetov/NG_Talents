import {
	type CertificationType,
	type EmploymentType,
	type RequirementType,
	type VacancyRegion,
	type WorkFormat,
} from '@/types/vacancies.interface'

const employmentLabels: Record<EmploymentType, string> = {
	SHIFT: 'Вахта',
	PERMANENT: 'Постоянная работа',
	PROJECT: 'Проектная работа',
	PART_TIME: 'Частичная занятость',
	TEMPORARY: 'Временная работа',
}

const regionLabels: Record<VacancyRegion, string> = {
	BASHKORTOSTAN: 'Башкортостан',
	KHMAO: 'ХМАО',
	YANAO: 'ЯНАО',
	TATARSTAN: 'Татарстан',
	OTHER: 'Другой регион',
}

const workFormatLabels: Record<WorkFormat, string> = {
	ONSITE: 'На месте',
	HYBRID: 'Гибридный',
	REMOTE: 'Удалённый',
}

const certificationLabels: Record<CertificationType, string> = {
	A1: 'Сертификат A1',
	B1_1: 'Сертификат B1.1',
	ELECTRICAL_SAFETY: 'Электробезопасность',
	NAKS: 'Сертификат НАКС',
	OTHER: 'Другой сертификат',
}

const requirementLabels: Record<RequirementType, string> = {
	EXPERIENCE: 'Опыт работы',
	EDUCATION: 'Образование',
	CERTIFICATE: 'Сертификат',
	LICENSE: 'Лицензия',
	SAFETY: 'Охрана труда',
	SKILL: 'Навык',
	OTHER: 'Требование',
}

export function getEmploymentLabel(value: string | null | undefined) {
	return value && value in employmentLabels
		? employmentLabels[value as EmploymentType]
		: undefined
}

export function getRegionLabel(value: string | null | undefined) {
	return value && value in regionLabels
		? regionLabels[value as VacancyRegion]
		: undefined
}

export function getWorkFormatLabel(value: string | null | undefined) {
	return value && value in workFormatLabels
		? workFormatLabels[value as WorkFormat]
		: undefined
}

export function getCertificationLabel(value: string | null | undefined) {
	return value && value in certificationLabels
		? certificationLabels[value as CertificationType]
		: undefined
}

export function getRequirementLabel(value: string | null | undefined) {
	return value && value in requirementLabels
		? requirementLabels[value as RequirementType]
		: undefined
}
