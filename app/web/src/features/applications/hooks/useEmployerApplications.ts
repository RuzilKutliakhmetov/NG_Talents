import { applicationsService } from '@/api/services/applications.service'
import { queryKeys } from '@/config/query-cache.config'
import { type EmployerApplicationQuery } from '@/types/applications.interface'
import { useQuery } from '@tanstack/react-query'

export function useEmployerApplications(
	employerId: string | null,
	query: EmployerApplicationQuery,
) {
	return useQuery({
		queryKey: employerId
			? queryKeys.applications.employerList(employerId, query)
			: ['applications', 'employer', null, 'list', query],
		queryFn: () => {
			if (!employerId) throw new Error('Employer ID is required.')
			return applicationsService.getEmployerApplications(employerId, query)
		},
		enabled: Boolean(employerId),
		retry: false,
	})
}
