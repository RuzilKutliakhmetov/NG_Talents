import { employerService } from '@/api/services/employer.service'
import { queryKeys } from '@/config/query-cache.config'
import { type EmployerCompanyCreateInput } from '@/types/employer.interface'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function useCreateEmployerCompany() {
	const queryClient = useQueryClient()
	return useMutation({
		retry: false,
		mutationFn: (input: EmployerCompanyCreateInput) =>
			employerService.createEmployerCompany(input),
		onSuccess: async company => {
			queryClient.setQueryData(queryKeys.employer.company(company.id), company)
			await queryClient.invalidateQueries({ queryKey: queryKeys.employer.all })
		},
	})
}
