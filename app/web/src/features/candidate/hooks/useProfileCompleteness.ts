import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useProfileCompleteness(resumeId?: string) {
	const userId = useCurrentUserId()
	return useQuery({
		queryKey: queryKeys.candidate.completeness(userId, resumeId),
		queryFn: () => candidateService.getProfileCompleteness(resumeId),
	})
}
