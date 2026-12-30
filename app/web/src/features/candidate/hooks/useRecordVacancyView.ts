import { candidateService } from '@/api/services/candidate.service'
import { useMutation } from '@tanstack/react-query'

export function useRecordVacancyView() {
	return useMutation({
		retry: false,
		mutationFn: candidateService.recordVacancyView,
	})
}
