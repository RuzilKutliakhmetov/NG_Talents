import { formatPublishedDate } from '@features/vacancies/helpers'

export function formatApplicationDate(value: string) {
	return formatPublishedDate(value) ?? '—'
}
