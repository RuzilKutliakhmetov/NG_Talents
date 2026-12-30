import { queryKeys } from '@/config/query-cache.config'
import { useQueryClient } from '@tanstack/react-query'

export function useRefreshEmployerVacancies(employerId: string) {
	const queryClient = useQueryClient()
	return () =>
		Promise.all([
			queryClient.invalidateQueries({
				queryKey: queryKeys.employer.vacancyLists(employerId),
			}),
			queryClient.invalidateQueries({
				queryKey: queryKeys.employer.dashboard(employerId),
			}),
		])
}
