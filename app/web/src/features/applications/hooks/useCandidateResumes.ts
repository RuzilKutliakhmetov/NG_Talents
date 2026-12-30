import { applicationsService } from '@/api/services/applications.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useCandidateResumes(enabled: boolean) {
	return useQuery({
		queryKey: queryKeys.applications.resumes,
		queryFn: applicationsService.getCandidateResumes,
		enabled,
		retry: false,
	})
}
