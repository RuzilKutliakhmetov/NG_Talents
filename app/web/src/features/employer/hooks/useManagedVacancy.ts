import { employerService } from '@/api/services/employer.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useManagedVacancy(
	employerId: string | null,
	vacancyId: string,
) {
	return useQuery({
		queryKey: queryKeys.employer.vacancy(employerId ?? null, vacancyId),
		queryFn: () => {
			if (!employerId) throw new Error('Employer ID is required.')
			return employerService.getManagedVacancy(employerId, vacancyId)
		},
		staleTime: 0,
		refetchOnWindowFocus: true,
		refetchInterval: 30000,
		enabled: Boolean(employerId && vacancyId),
		retry: false,
	})
}
