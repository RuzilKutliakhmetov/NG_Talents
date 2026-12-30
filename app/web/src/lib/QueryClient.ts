import { normalizeApiError } from '@/api/api-error'
import {
	CACHE_TIMES,
	QUERY_DEFAULTS,
	queryKeys,
} from '@/config/query-cache.config'
import { MutationCache, QueryClient } from '@tanstack/react-query'

export const queryClient: QueryClient = new QueryClient({
	mutationCache: new MutationCache({
		onError: async error => {
			const { code } = normalizeApiError(error)
			if (code === 'APPLICATION_STATUS_CONFLICT') {
				await queryClient.invalidateQueries({
					queryKey: queryKeys.applications.all,
				})
			} else if (
				code === 'VACANCY_STATUS_CONFLICT' ||
				code === 'VACANCY_NOT_PUBLISHED' ||
				code === 'VACANCY_NOT_FOUND'
			) {
				await Promise.all(
					[
						queryKeys.moderation.all,
						queryKeys.employer.all,
						queryKeys.vacancies.all,
						queryKeys.publicEmployer.all,
						queryKeys.candidate.all,
						queryKeys.applications.all,
					].map(queryKey => queryClient.invalidateQueries({ queryKey })),
				)
			}
		},
	}),
	defaultOptions: QUERY_DEFAULTS,
})

// Other sessions can withdraw a publication while this page is open.
const publicationRefresh = {
	staleTime: 0,
	refetchOnWindowFocus: true,
	refetchInterval: 30000,
}
for (const key of [
	queryKeys.vacancies.all,
	queryKeys.publicEmployer.all,
	queryKeys.applications.candidate,
	queryKeys.candidate.favorites,
	queryKeys.candidate.history,
]) {
	queryClient.setQueryDefaults(key, { ...publicationRefresh, gcTime: 0 })
}

for (const queryKey of [
	queryKeys.messages.all,
	queryKeys.notifications.all,
	queryKeys.moderation.all,
]) {
	queryClient.setQueryDefaults(queryKey, CACHE_TIMES.REALTIME)
}
