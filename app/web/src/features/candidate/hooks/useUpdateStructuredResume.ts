import { candidateService } from '@/api/services/candidate.service'
import { type StructuredResumeInput } from '@/types/candidate.interface'
import { refreshResumeData } from '@features/candidate/helpers'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useUpdateStructuredResume(id: string) {
	const client = useQueryClient()
	const userId = useCurrentUserId()
	return useMutation({
		retry: false,
		mutationFn: (input: StructuredResumeInput) =>
			candidateService.updateStructuredResume(id, input),
		onSuccess: () => refreshResumeData(client, userId),
	})
}
