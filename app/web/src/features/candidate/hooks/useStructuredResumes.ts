import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useStructuredResumes() {
	const userId = useCurrentUserId()
	return useQuery({
		queryKey: queryKeys.candidate.resumes(userId),
		queryFn: candidateService.getStructuredResumes,
		enabled: Boolean(userId),
	})
}
