import { applicationsService } from '@/api/services/applications.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useCandidateApplicationHistory(id: string) {
	return useQuery({
		queryKey: queryKeys.applications.candidateHistory(id),
		queryFn: () => applicationsService.getCandidateApplicationHistory(id),
		enabled: Boolean(id),
		retry: false,
	})
}
