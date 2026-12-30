import { employerService } from '@/api/services/employer.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useEmployerCompany(id: string | null) {
	return useQuery({
		queryKey: queryKeys.employer.company(id ?? null),
		queryFn: () => {
			if (!id) throw new Error('Employer ID is required.')
			return employerService.getEmployerCompany(id)
		},
		enabled: Boolean(id),
		retry: false,
	})
}
