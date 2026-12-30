import { applicationsService } from '@/api/services/applications.service'
import { queryKeys } from '@/config/query-cache.config'
import { type CandidateApplicationQuery } from '@/types/applications.interface'
import { useQuery } from '@tanstack/react-query'

export function useCandidateApplications(
	query: CandidateApplicationQuery,
	enabled = true,
) {
	return useQuery({
		queryKey: queryKeys.applications.candidateList(query),
		queryFn: () => applicationsService.getCandidateApplications(query),
		enabled,
		retry: false,
	})
}
