import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useVacancyHistory(enabled = true) {
	return useQuery({
		queryKey: queryKeys.candidate.history,
		queryFn: candidateService.getVacancyHistory,
		enabled,
	})
}
