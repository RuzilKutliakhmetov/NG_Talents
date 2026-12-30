import { candidateService } from '@/api/services/candidate.service'
import { useResumeAction } from './useResumeAction'

export const useCopyResume = () => useResumeAction(candidateService.copyResume)
