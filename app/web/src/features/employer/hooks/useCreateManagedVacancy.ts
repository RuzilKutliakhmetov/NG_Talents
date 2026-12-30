import { employerService } from '@/api/services/employer.service'
import { queryKeys } from '@/config/query-cache.config'
import { type VacancyWriteInput } from '@/types/employer.interface'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRefreshEmployerVacancies } from './useRefreshEmployerVacancies'

export function useCreateManagedVacancy(employerId: string) {
	const invalidate = useRefreshEmployerVacancies(employerId)
	const queryClient = useQueryClient()
	return useMutation({
		retry: false,
		mutationFn: (input: VacancyWriteInput) =>
			employerService.createManagedVacancy(employerId, input),
		onSuccess: async vacancy => {
			queryClient.setQueryData(
				queryKeys.employer.vacancy(employerId, vacancy.id),
				vacancy,
			)
			await invalidate()
		},
	})
}
