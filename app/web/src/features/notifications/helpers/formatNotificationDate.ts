const formatter = new Intl.DateTimeFormat('ru-RU', {
	dateStyle: 'medium',
	timeStyle: 'short',
})

export function formatNotificationDate(value: string) {
	return formatter.format(new Date(value))
}
