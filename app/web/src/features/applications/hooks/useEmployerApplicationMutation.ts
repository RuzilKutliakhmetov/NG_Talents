import { queryKeys } from '@/config/query-cache.config'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function useEmployerApplicationMutation<TVariables, TResult>(
	employerId: string,
	applicationId: string,
	mutationFn: (variables: TVariables) => Promise<TResult>,
) {
	const queryClient = useQueryClient()
	return useMutation({
		retry: false,
		mutationFn,
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({
					queryKey: queryKeys.applications.employerLists(employerId),
				}),
				queryClient.invalidateQueries({
					queryKey: queryKeys.employer.dashboard(employerId),
				}),
				queryClient.invalidateQueries({
					queryKey: queryKeys.applications.employerDetail(
						employerId,
						applicationId,
					),
				}),
				queryClient.invalidateQueries({
					queryKey: queryKeys.applications.employerHistory(
						employerId,
						applicationId,
					),
				}),
				queryClient.invalidateQueries({
					queryKey: queryKeys.applications.candidateLists,
				}),
			])
		},
	})
}
