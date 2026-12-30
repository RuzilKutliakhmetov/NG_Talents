import { normalizeApiError } from '@/api/api-error'
import { applicationsService } from '@/api/services/applications.service'
import { queryKeys } from '@/config/query-cache.config'
import { type CreateApplicationInput } from '@/types/applications.interface'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function useCreateApplication() {
	const queryClient = useQueryClient()
	return useMutation({
		retry: false,
		mutationFn: (input: CreateApplicationInput) =>
			applicationsService.createApplication(input),
		onError: async error => {
			if (normalizeApiError(error).code === 'APPLICATION_ALREADY_EXISTS') {
				await queryClient.invalidateQueries({
					queryKey: queryKeys.applications.candidateLists,
				})
			}
		},
		onSuccess: async application => {
			await Promise.all([
				queryClient.invalidateQueries({
					predicate: ({ queryKey }) =>
						queryKey[0] === 'candidate' && queryKey[2] === 'recommendations',
				}),
				queryClient.invalidateQueries({
					queryKey: queryKeys.applications.candidateLists,
				}),
				queryClient.invalidateQueries({
					queryKey: queryKeys.applications.candidateDetail(application.id),
				}),
			])
		},
	})
}
