import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useFavoriteVacancies(enabled = true) {
	return useQuery({
		queryKey: queryKeys.candidate.favorites,
		queryFn: candidateService.getFavoriteVacancies,
		enabled,
	})
}
