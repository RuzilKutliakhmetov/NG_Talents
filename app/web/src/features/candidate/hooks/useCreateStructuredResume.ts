import { candidateService } from '@/api/services/candidate.service'
import { type StructuredResumeInput } from '@/types/candidate.interface'
import { refreshResumeData } from '@features/candidate/helpers'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useCreateStructuredResume() {
	const client = useQueryClient()
	const userId = useCurrentUserId()
	return useMutation({
		retry: false,
		mutationFn: (input: StructuredResumeInput) =>
			candidateService.createStructuredResume(input),
		onSuccess: () => refreshResumeData(client, userId),
	})
}
