import { queryKeys } from '@/config/query-cache.config'
import { useQueryClient } from '@tanstack/react-query'

export async function refreshResumeData(
	client: ReturnType<typeof useQueryClient>,
	userId: string | null,
) {
	await Promise.all([
		client.invalidateQueries({ queryKey: queryKeys.candidate.resumes(userId) }),
		client.invalidateQueries({
			queryKey: queryKeys.candidate.completeness(userId),
		}),
		client.invalidateQueries({
			queryKey: queryKeys.candidate.recommendations(userId),
		}),
		client.invalidateQueries({
			queryKey: queryKeys.applications.resumes,
		}),
	])
}
