import { refreshResumeData } from '@features/candidate/helpers'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useResumeAction<T>(mutationFn: (id: string) => Promise<T>) {
	const client = useQueryClient()
	const userId = useCurrentUserId()
	return useMutation({
		retry: false,
		mutationFn,
		onSuccess: () => refreshResumeData(client, userId),
	})
}
