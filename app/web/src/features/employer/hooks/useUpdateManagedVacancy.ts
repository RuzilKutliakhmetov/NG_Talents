import { employerService } from '@/api/services/employer.service'
import { queryKeys } from '@/config/query-cache.config'
import { type VacancyWriteUpdateInput } from '@/types/employer.interface'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRefreshEmployerVacancies } from './useRefreshEmployerVacancies'

export function useUpdateManagedVacancy(employerId: string, vacancyId: string) {
	const invalidate = useRefreshEmployerVacancies(employerId)
	const queryClient = useQueryClient()
	return useMutation({
		retry: false,
		mutationFn: (input: VacancyWriteUpdateInput) =>
			employerService.updateManagedVacancy(employerId, vacancyId, input),
		onSuccess: async vacancy => {
			queryClient.setQueryData(
				queryKeys.employer.vacancy(employerId, vacancyId),
				{
					...vacancy,
					feedback: queryClient.getQueryData<typeof vacancy>(
						queryKeys.employer.vacancy(employerId, vacancyId),
					)?.feedback,
				},
			)
			await invalidate()
		},
	})
}
