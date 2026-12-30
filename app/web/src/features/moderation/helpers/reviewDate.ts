export function formatDateTime(value: string | null | undefined) {
	if (!value) return 'Не указана'
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return 'Не указана'
	return new Intl.DateTimeFormat('ru-RU', {
		dateStyle: 'medium',
		timeStyle: 'short',
	}).format(date)
}
