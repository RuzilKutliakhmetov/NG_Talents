import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function useFavoriteVacancyRemove() {
	const client = useQueryClient()
	return useMutation({
		retry: false,
		mutationFn: candidateService.removeFavoriteVacancy,
		onSuccess: () =>
			client.invalidateQueries({ queryKey: queryKeys.candidate.favorites }),
	})
}
