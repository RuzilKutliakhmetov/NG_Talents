import type { ApplicationStatus } from '@/types/applications.interface'

export const APPLICATION_STATUSES: ApplicationStatus[] = [
	'NEW',
	'VIEWED',
	'IN_REVIEW',
	'INTERVIEW',
	'OFFER',
	'HIRED',
	'REJECTED',
	'WITHDRAWN',
]

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
	NEW: 'Новый',
	VIEWED: 'Просмотрен',
	IN_REVIEW: 'На рассмотрении',
	INTERVIEW: 'Собеседование',
	OFFER: 'Предложение о работе',
	HIRED: 'Принят',
	REJECTED: 'Отклонён',
	WITHDRAWN: 'Отозван',
}
