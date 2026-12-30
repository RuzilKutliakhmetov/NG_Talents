import { candidateService } from '@/api/services/candidate.service'
import { queryKeys } from '@/config/query-cache.config'
import { type CandidateProfileUpdateInput } from '@/types/candidate.interface'
import { refreshResumeData } from '@features/candidate/helpers'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCurrentUserId } from './useCurrentUserId'

export function useSaveCandidateProfile() {
	const queryClient = useQueryClient()
	const userId = useCurrentUserId()
	return useMutation({
		retry: false,
		mutationFn: (input: CandidateProfileUpdateInput) =>
			candidateService.updateCandidateProfile(input),
		onSuccess: profile => {
			queryClient.setQueryData(queryKeys.candidate.profile(userId), profile)
			return refreshResumeData(queryClient, userId)
		},
	})
}
