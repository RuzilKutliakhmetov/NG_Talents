import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function useSavedSearchMutations() {
	const client = useQueryClient()
	const invalidate = () =>
		client.invalidateQueries({ queryKey: queryKeys.candidate.savedSearches })
	return {
		create: useMutation({
			retry: false,
			mutationFn: candidateService.createSavedSearch,
			onSuccess: invalidate,
		}),
		update: useMutation({
			retry: false,
			mutationFn: candidateService.updateSavedSearch,
			onSuccess: invalidate,
		}),
		remove: useMutation({
			retry: false,
			mutationFn: candidateService.deleteSavedSearch,
			onSuccess: invalidate,
		}),
	}
}
