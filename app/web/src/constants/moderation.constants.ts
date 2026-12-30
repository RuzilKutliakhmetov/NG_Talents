export const actions = {
	APPROVE: 'Опубликовано',
	RETURN_FOR_REVISION: 'На доработку',
	REJECT: 'Отклонено',
	UNPUBLISH: 'Снято с публикации',
	SUBMIT: 'Подано на проверку',
	RESUBMIT: 'Повторная подача',
	START_MODERATION: 'Взято в работу',
	RELEASE: 'Освобождено',
	REASSIGN: 'Переназначено',
}

export const decisions = {
	REJECT: ['reject', 'Отклонить вакансию'],
	RETURN_FOR_REVISION: ['return-for-revision', 'Вернуть на доработку'],
	UNPUBLISH: ['unpublish', 'Снять с публикации'],
} as const

export const fields = {
	title: 'Название',
	description: 'Описание',
	responsibilities: 'Обязанности',
	requirementsText: 'Требования',
	conditions: 'Условия',
	schedule: 'График',
	locationAddress: 'Адрес',
}

export const outcomes = {
	APPROVE: ['approve', 'Опубликовать', 4],
	RETURN_FOR_REVISION: ['return-for-revision', 'На доработку', 3],
	REJECT: ['reject', 'Отклонить', 5],
} as const
