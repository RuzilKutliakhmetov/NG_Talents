import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { authStore } from '@features/auth/store'
import { useQuery } from '@tanstack/react-query'

export function useResumeStatistics(
	id: string,
	days: string,
	from: string,
	to: string,
) {
	const userId = authStore(s => s.user?.id)
	const valid = days !== 'custom' || Boolean(from && to && from <= to)
	const query = useQuery({
		queryKey: queryKeys.candidate.statistics(userId, id, days, from, to),
		enabled: !!userId && valid,
		queryFn: async () =>
			candidateService.getStatistics(
				id,
				days === 'custom' ? { from, to } : { days },
			),
	})
	return { query, valid }
}
