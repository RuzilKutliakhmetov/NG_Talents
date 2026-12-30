import { vacanciesService } from '@/api/services/vacancies.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function usePublicVacancy(id: string, enabled = true) {
	return useQuery({
		queryKey: queryKeys.vacancies.detail(id),
		queryFn: () => vacanciesService.getPublicVacancy(id),
		enabled,
		staleTime: 0,
		retry: false,
	})
}
