const formatter = new Intl.NumberFormat('ru-RU', {
	maximumFractionDigits: 0,
})

const publishedDateFormatter = new Intl.DateTimeFormat('ru-RU', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
})

export function formatSalary(
	min: number | null | undefined,
	max: number | null | undefined,
	currency: string | null | undefined,
): string {
	if (min == null && max == null) return 'Зарплата не указана'

	function createAmountFormatter() {
		if (currency && /^[A-Za-z]{3}$/.test(currency)) {
			try {
				return new Intl.NumberFormat('ru-RU', {
					style: 'currency',
					currency,
					maximumFractionDigits: 0,
				}).format
			} catch (error) {
				if (!(error instanceof RangeError)) throw error
			}
		}
		return (amount: number) =>
			currency
				? `${formatter.format(amount)} ${currency}`
				: formatter.format(amount)
	}

	const formatAmount = createAmountFormatter()
	if (min != null && max != null)
		return `${formatAmount(min)} – ${formatAmount(max)}`
	return formatAmount(min ?? max ?? 0)
}

export function formatPublishedDate(value: string | null | undefined) {
	if (!value) return undefined
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return undefined
	return publishedDateFormatter.format(date)
}
