import { applicationsService } from '@/api/services/applications.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useEmployerApplicationHistory(
	employerId: string,
	applicationId: string,
) {
	return useQuery({
		queryKey: queryKeys.applications.employerHistory(employerId, applicationId),
		queryFn: () =>
			applicationsService.getEmployerApplicationHistory(
				employerId,
				applicationId,
			),
		enabled: Boolean(employerId && applicationId),
		retry: false,
	})
}
