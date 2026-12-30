import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useStructuredResume(id: string) {
	const userId = useCurrentUserId()
	return useQuery({
		queryKey: queryKeys.candidate.resume(userId, id),
		queryFn: () => candidateService.getStructuredResume(id),
		enabled: Boolean(userId && id),
	})
}
