import { applicationsService } from '@/api/services/applications.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useEmployerApplicationResume(
	employerId: string,
	applicationId: string,
) {
	return useQuery({
		queryKey: queryKeys.applications.employerResume(employerId, applicationId),
		queryFn: () =>
			applicationsService.getEmployerApplicationResume(
				employerId,
				applicationId,
			),
		enabled: Boolean(employerId && applicationId),
		retry: false,
	})
}
