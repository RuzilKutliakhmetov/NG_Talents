import { applicationsService } from '@/api/services/applications.service'
import { type ApplicationStatusInput } from '@/types/applications.interface'
import { useEmployerApplicationMutation } from './useEmployerApplicationMutation'

export function useUpdateEmployerApplicationStatus(
	employerId: string,
	applicationId: string,
) {
	return useEmployerApplicationMutation(
		employerId,
		applicationId,
		(input: ApplicationStatusInput) =>
			applicationsService.updateEmployerApplicationStatus(
				employerId,
				applicationId,
				input,
			),
	)
}
