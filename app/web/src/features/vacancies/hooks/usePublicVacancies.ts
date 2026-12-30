import { vacanciesService } from '@/api/services/vacancies.service'
import { queryKeys } from '@/config/query-cache.config'
import { type VacancyListParams } from '@/types/vacancies.interface'
import { useQuery } from '@tanstack/react-query'

export function usePublicVacancies(params: VacancyListParams) {
	return useQuery({
		queryKey: queryKeys.vacancies.list(params),
		queryFn: () => vacanciesService.getPublicVacancies(params),
		staleTime: 0,
		retry: false,
	})
}
