import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function useVacancyHistoryMutations() {
	const client = useQueryClient()
	const invalidate = () =>
		client.invalidateQueries({ queryKey: queryKeys.candidate.history })
	return {
		remove: useMutation({
			retry: false,
			mutationFn: candidateService.removeVacancyHistory,
			onSuccess: invalidate,
		}),
		clear: useMutation({
			retry: false,
			mutationFn: candidateService.clearVacancyHistory,
			onSuccess: invalidate,
		}),
	}
}
