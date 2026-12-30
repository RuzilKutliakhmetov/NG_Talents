import { applicationsService } from '@/api/services/applications.service'
import { useEmployerApplicationMutation } from './useEmployerApplicationMutation'

export function useUpdateEmployerApplicationComment(
	employerId: string,
	applicationId: string,
) {
	return useEmployerApplicationMutation(
		employerId,
		applicationId,
		(comment: string) =>
			applicationsService.updateEmployerApplicationComment(
				employerId,
				applicationId,
				comment,
			),
	)
}
