import { type CandidateApplicationQuery } from '@/types/applications.interface'
import { useCandidateApplications } from './useCandidateApplications'

export function useVacancyApplication(vacancyId: string, enabled: boolean) {
	const query: CandidateApplicationQuery = {
		page: 1,
		limit: 1,
		sort: 'appliedAt',
		direction: 'desc',
		vacancyId,
	}
	return useCandidateApplications(query, Boolean(vacancyId && enabled))
}
