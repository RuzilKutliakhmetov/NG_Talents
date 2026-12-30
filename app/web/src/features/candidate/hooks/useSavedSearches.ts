import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useSavedSearches(enabled = true) {
	return useQuery({
		queryKey: queryKeys.candidate.savedSearches,
		queryFn: candidateService.getSavedSearches,
		enabled,
	})
}
