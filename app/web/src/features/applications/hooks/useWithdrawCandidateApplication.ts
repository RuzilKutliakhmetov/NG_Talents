import { applicationsService } from '@/api/services/applications.service'
import { queryKeys } from '@/config/query-cache.config'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function useWithdrawCandidateApplication(id: string) {
	const queryClient = useQueryClient()
	return useMutation({
		retry: false,
		mutationFn: () => applicationsService.withdrawCandidateApplication(id),
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({
					queryKey: queryKeys.applications.candidateLists,
				}),
				queryClient.invalidateQueries({
					queryKey: queryKeys.applications.candidateDetail(id),
				}),
				queryClient.invalidateQueries({
					queryKey: queryKeys.applications.candidateHistory(id),
				}),
			])
		},
	})
}
