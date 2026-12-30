import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function useFavoriteVacancyMutation() {
	const client = useQueryClient()
	return useMutation({
		retry: false,
		mutationFn: ({
			vacancyId,
			favorite,
		}: {
			vacancyId: string
			favorite: boolean
		}) =>
			favorite
				? candidateService.addFavoriteVacancy(vacancyId)
				: candidateService.removeFavoriteVacancy(vacancyId),
		onSuccess: () =>
			client.invalidateQueries({ queryKey: queryKeys.candidate.favorites }),
	})
}
