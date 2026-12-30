import { type CandidateProfileSectionsInput } from '@/types/candidate.interface'

export function validateCandidateProfileSections({
	experiences = [],
	educations = [],
	certifications = [],
	languages = [],
	portfolioLinks = [],
}: CandidateProfileSectionsInput): string | null {
	if (
		!experiences.every(
			item =>
				item.companyName.trim() &&
				item.position.trim() &&
				item.startDate &&
				(!item.endDate || new Date(item.endDate) >= new Date(item.startDate)) &&
				(!item.isCurrent || !item.endDate),
		)
	) {
		return 'Заполните компанию, должность и корректный период работы.'
	}
	if (
		!educations.every(
			item =>
				item.institution.trim() &&
				item.specialization.trim() &&
				Boolean(item.startDate) &&
				(item.isIncomplete
					? !item.endDate
					: Boolean(item.endDate) &&
						(!item.startDate ||
							new Date(item.endDate!) >= new Date(item.startDate))),
		)
	) {
		return 'Заполните учебное заведение, специальность и проверьте даты обучения.'
	}
	if (
		!certifications.every(
			item =>
				item.name.trim() &&
				(!item.issuedAt ||
					!item.expiresAt ||
					new Date(item.expiresAt) >= new Date(item.issuedAt)),
		)
	) {
		return 'Укажите название сертификата или курса и проверьте даты.'
	}
	if (
		!languages.every(item => item.name.trim()) ||
		new Set(languages.map(item => item.name.trim().toLowerCase())).size !==
			languages.length
	) {
		return 'Укажите языки и удалите дубликаты.'
	}
	if (
		!portfolioLinks.every(item => {
			if (!item.title.trim()) return false
			try {
				const url = new URL(item.url)
				return (
					/^https?:\/\//i.test(item.url) &&
					!/\s/.test(item.url) &&
					(url.hostname.includes('.') || url.hostname.startsWith('['))
				)
			} catch {
				return false
			}
		})
	) {
		return 'Укажите название проекта и корректную ссылку, начинающуюся с http:// или https://.'
	}
	return null
}
