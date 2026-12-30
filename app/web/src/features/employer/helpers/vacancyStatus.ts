import { type ManagedVacancy } from '@/types/employer.interface'

export const STATUS_LABELS: Record<ManagedVacancy['status'], string> = {
	DRAFT: 'Черновик',
	PENDING_MODERATION: 'Ожидает модерации',
	MODERATION: 'На модерации',
	PUBLISHED: 'Опубликована',
	PAUSED: 'Приостановлена',
	CLOSED: 'Закрыта',
	REJECTED: 'Отклонена',
	ARCHIVED: 'В архиве',
	UNPUBLISHED: 'Снята с публикации',
}

export function vacancyEditRestriction(status: ManagedVacancy['status']) {
	if (status === 'UNPUBLISHED')
		return 'Модератор снял вакансию с публикации. Исправить и отправить её повторно можно после возврата на доработку.'
	if (status === 'PENDING_MODERATION' || status === 'MODERATION')
		return 'Вакансия отправлена на проверку. Дождитесь решения модератора.'
	if (status === 'PUBLISHED' || status === 'PAUSED')
		return 'Опубликованные и приостановленные вакансии нельзя редактировать.'
	if (status === 'DRAFT' || status === 'REJECTED') return null
	return 'Вакансия доступна только для просмотра.'
}
