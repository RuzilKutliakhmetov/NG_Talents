import { queryKeys } from '@/config/query-cache.config'
import { moderationService } from '@/api/services/moderation.service'
import { authStore } from '@features/auth/store'
import { useQuery } from '@tanstack/react-query'

export function useSection<T>(resource: string, params: URLSearchParams) {
	const user = authStore(s => s.user?.id)
	return useQuery({
		queryKey: queryKeys.moderation.section(resource,user,params.toString()),
		enabled: !!user,
		refetchInterval: 30000,
		retry: false,
		queryFn: async ({ signal }) =>
			moderationService.getSection<T>(resource,params,signal),
	})
}
