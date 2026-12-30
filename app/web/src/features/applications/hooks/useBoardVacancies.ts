import { employerService } from '@/api/services/employer.service'
import { queryKeys } from '@/config/query-cache.config'
import { useInfiniteQuery } from '@tanstack/react-query'

export function useBoardVacancies(employerId: string) {
	return useInfiniteQuery({
		queryKey: queryKeys.employer.boardOptions(employerId),
		initialPageParam: 1,
		queryFn: ({ pageParam }) =>
			employerService.getManagedVacancies(employerId, {
				page: pageParam,
				limit: 50,
				sort: 'createdAt',
				direction: 'desc',
			}),
		getNextPageParam: ({ meta }) =>
			meta.page < meta.totalPages ? meta.page + 1 : undefined,
	})
}
