import { applicationsService } from '@/api/services/applications.service'
import { useEmployerApplicationMutation } from './useEmployerApplicationMutation'

export function useMarkEmployerApplicationViewed(
	employerId: string,
	applicationId: string,
) {
	return useEmployerApplicationMutation(employerId, applicationId, () =>
		applicationsService.markEmployerApplicationViewed(
			employerId,
			applicationId,
		),
	)
}
