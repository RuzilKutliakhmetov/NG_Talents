import { applicationsService } from '@/api/services/applications.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useEmployerApplication(
	employerId: string | null,
	applicationId: string,
) {
	return useQuery({
		queryKey: employerId
			? queryKeys.applications.employerDetail(employerId, applicationId)
			: ['applications', 'employer', null, 'detail', applicationId],
		queryFn: () => {
			if (!employerId) throw new Error('Employer ID is required.')
			return applicationsService.getEmployerApplication(
				employerId,
				applicationId,
			)
		},
		enabled: Boolean(employerId && applicationId),
		retry: false,
	})
}
