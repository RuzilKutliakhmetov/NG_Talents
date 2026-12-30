import { applicationsService } from '@/api/services/applications.service'
import { queryKeys } from '@/config/query-cache.config'
import { type Filters } from '@/types/applications.interface'
import { useInfiniteQuery } from '@tanstack/react-query'

export function useApplicationLane(
	employerId: string,
	filters: Filters,
	list: boolean,
) {
	return useInfiniteQuery({
		queryKey: queryKeys.applications.employerInfinite(
			employerId,
			filters,
			list,
		),
		initialPageParam: 1,
		queryFn: ({ pageParam }) =>
			applicationsService.getEmployerApplications(employerId, {
				...filters,
				page: pageParam,
				limit: list ? 20 : 8,
				sort: 'appliedAt',
				direction: 'desc',
			}),
		getNextPageParam: ({ pagination: p }) =>
			p.page < p.totalPages ? p.page + 1 : undefined,
		retry: false,
	})
}
