import { employerService } from '@/api/services/employer.service'
import { queryKeys } from '@/config/query-cache.config'
import { type VacancyManagementQuery } from '@/types/employer.interface'
import { useQuery } from '@tanstack/react-query'

export function useManagedVacancies(
	employerId: string | null,
	query: VacancyManagementQuery,
) {
	return useQuery({
		queryKey: queryKeys.employer.vacancies(employerId ?? null, query),
		queryFn: () => {
			if (!employerId) throw new Error('Employer ID is required.')
			return employerService.getManagedVacancies(employerId, query)
		},
		staleTime: 0,
		refetchOnWindowFocus: true,
		refetchInterval: 30000,
		enabled: Boolean(employerId),
		retry: false,
	})
}
