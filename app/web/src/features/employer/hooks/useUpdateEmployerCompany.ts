import { employerService } from '@/api/services/employer.service'
import { queryKeys } from '@/config/query-cache.config'
import { type EmployerCompanyUpdateInput } from '@/types/employer.interface'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function useUpdateEmployerCompany(id: string) {
	const queryClient = useQueryClient()
	return useMutation({
		retry: false,
		mutationFn: (input: EmployerCompanyUpdateInput) =>
			employerService.updateEmployerCompany(id, input),
		onSuccess: async company => {
			queryClient.setQueryData(queryKeys.employer.company(id), company)
			await queryClient.invalidateQueries({ queryKey: queryKeys.employer.all })
		},
	})
}
