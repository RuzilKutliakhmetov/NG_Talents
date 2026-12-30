import { employerService } from '@/api/services/employer.service'
import { queryKeys } from '@/config/query-cache.config'
import { type VacancyStatusAction } from '@/types/employer.interface'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRefreshEmployerVacancies } from './useRefreshEmployerVacancies'

export function useVacancyStatusAction(employerId: string, vacancyId: string) {
	const invalidate = useRefreshEmployerVacancies(employerId)
	const queryClient = useQueryClient()
	return useMutation({
		retry: false,
		mutationFn: (action: VacancyStatusAction) =>
			employerService.transitionManagedVacancy(employerId, vacancyId, action),
		onSuccess: async vacancy => {
			queryClient.setQueryData(
				queryKeys.employer.vacancy(employerId, vacancyId),
				vacancy,
			)
			await invalidate()
		},
	})
}
