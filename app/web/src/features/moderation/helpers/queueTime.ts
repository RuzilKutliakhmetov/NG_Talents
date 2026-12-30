export function date(value?: string | null) {
	return value
		? new Date(value).toLocaleString('ru-RU', {
				timeZone: 'Asia/Yekaterinburg',
				day: 'numeric',
				month: 'short',
				hour: '2-digit',
				minute: '2-digit',
			})
		: '—'
}

export function elapsed(value: string | undefined, time: number) {
	if (!value) return '—'
	const mins = Math.max(0, Math.floor((time - Date.parse(value)) / 60000))
	return mins >= 1440
		? Math.floor(mins / 1440) + ' д ' + Math.floor((mins % 1440) / 60) + ' ч'
		: mins >= 60
			? Math.floor(mins / 60) + ' ч ' + (mins % 60) + ' мин'
			: mins + ' мин'
}
