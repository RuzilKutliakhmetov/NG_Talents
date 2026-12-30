import { queryKeys } from '@/config/query-cache.config'
import { moderationService } from '@/api/services/moderation.service'
import { authStore } from '@features/auth/store'
import { useQuery } from '@tanstack/react-query'

export function useWorkspaceQueue(params: URLSearchParams) {
	const actor = authStore(s => s.user?.id)
	return useQuery({
		queryKey: queryKeys.moderation.workspace(actor, params.toString()),
		enabled: !!actor,
		queryFn: ({ signal }) =>
			moderationService.fetchWorkspaceQueue(params, signal),
		retry: false,
		refetchInterval: 30000,
	})
}
