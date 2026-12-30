import { applicationsService } from '@/api/services/applications.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useCandidateApplication(id: string) {
	return useQuery({
		queryKey: queryKeys.applications.candidateDetail(id),
		queryFn: () => applicationsService.getCandidateApplication(id),
		enabled: Boolean(id),
		retry: false,
	})
}
