export function shortDate(value: string) {
	return new Date(value).toLocaleDateString('ru-RU', {
		timeZone: 'Asia/Yekaterinburg',
		day: 'numeric',
		month: 'short',
	})
}

export function businessDay(time: number) {
	return new Date(time + 5 * 3600000).toISOString().slice(0, 10)
}
