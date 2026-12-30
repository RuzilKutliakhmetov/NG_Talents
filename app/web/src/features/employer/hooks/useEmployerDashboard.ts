import { employerService } from '@/api/services/employer.service'
import { queryKeys } from '@/config/query-cache.config'
import { useQuery } from '@tanstack/react-query'

export function useEmployerDashboard(id: string | null, days: number) {
	const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
	const query = useQuery({
		queryKey: queryKeys.employer.dashboard(id, days, timeZone),
		refetchOnWindowFocus: true,
		refetchInterval: 30000,
		enabled: Boolean(id),
		queryFn: async () => employerService.getDashboard(id!, { days, timeZone }),
		retry: false,
		staleTime: 0,
	})
	return { query, timeZone }
}
