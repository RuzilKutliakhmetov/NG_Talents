import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useCandidateProfile(enabled = true) {
	const userId = useCurrentUserId()
	return useQuery({
		queryKey: queryKeys.candidate.profile(userId),
		queryFn: candidateService.getCandidateProfile,
		enabled: enabled && Boolean(userId),
	})
}
