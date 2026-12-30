export function formatResumePeriod(
	start: string | null,
	end: string | null,
	ongoing?: string,
) {
	const format = (date: string) =>
		date.slice(0, 10).split('-').reverse().join('.')
	return [start && format(start), ongoing || (end && format(end))]
		.filter(Boolean)
		.join(' — ')
}
