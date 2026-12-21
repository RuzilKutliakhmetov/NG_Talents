import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addFavoriteVacancy, clearVacancyHistory, createSavedSearch, deleteSavedSearch, getFavoriteVacancies, getSavedSearches, getVacancyHistory, recordVacancyView, removeFavoriteVacancy, removeVacancyHistory, updateSavedSearch, getProfileCompleteness } from './api'
import { authStore } from '@/features/auth/store'
import { makePrimary, archiveResume, copyResume, createStructuredResume, deleteResume, getCandidateProfile, getStructuredResume, getStructuredResumes, publishResume, unpublishResume, updateCandidateProfile, updateStructuredResume } from './api'
import type { CandidateProfileUpdateInput, StructuredResumeInput } from './types'
export const candidateKeys = { all: ['candidate'] as const, profile: (userId: string | null) => [...candidateKeys.all, userId, 'profile'] as const, resumes: (userId: string | null) => [...candidateKeys.all, userId, 'resumes'] as const, resume: (userId: string | null, id: string) => [...candidateKeys.resumes(userId), id] as const }
async function refreshResumeData(client: ReturnType<typeof useQueryClient>, userId:string|null) {
  await Promise.all([
    client.invalidateQueries({queryKey:candidateKeys.resumes(userId)}),
    client.invalidateQueries({queryKey:['candidate',userId,'completeness']}),
    client.invalidateQueries({queryKey:['candidate',userId,'recommendations']}),
    client.invalidateQueries({queryKey:['applications','candidate','resumes']}),
  ])
}
function useCurrentUserId() { return authStore(state => state.user?.id ?? null) }
export function useCandidateProfile(enabled = true) { const userId = useCurrentUserId(); return useQuery({ queryKey: candidateKeys.profile(userId), queryFn: getCandidateProfile, enabled: enabled && Boolean(userId) }) }
export function useSaveCandidateProfile() { const queryClient = useQueryClient(); const userId = useCurrentUserId(); return useMutation({ mutationFn: (input: CandidateProfileUpdateInput) => updateCandidateProfile(input), onSuccess: profile => { queryClient.setQueryData(candidateKeys.profile(userId), profile); return refreshResumeData(queryClient,userId) } }) }
export function useStructuredResumes() { const userId = useCurrentUserId(); return useQuery({ queryKey: candidateKeys.resumes(userId), queryFn: getStructuredResumes, enabled: Boolean(userId) }) }
export function useStructuredResume(id: string) { const userId = useCurrentUserId(); return useQuery({ queryKey: candidateKeys.resume(userId, id), queryFn: () => getStructuredResume(id), enabled: Boolean(userId && id) }) }
function useResumeAction<T>(mutationFn: (id: string) => Promise<T>) { const client = useQueryClient(); const userId = useCurrentUserId(); return useMutation({ mutationFn, onSuccess: () => refreshResumeData(client,userId) }) }
export function useCreateStructuredResume() { const client = useQueryClient(); const userId = useCurrentUserId(); return useMutation({ mutationFn: (input: StructuredResumeInput) => createStructuredResume(input), onSuccess: () => refreshResumeData(client,userId) }) }
export function useUpdateStructuredResume(id: string) { const client = useQueryClient(); const userId = useCurrentUserId(); return useMutation({ mutationFn: (input: StructuredResumeInput) => updateStructuredResume(id, input), onSuccess: () => refreshResumeData(client,userId) }) }
export const useMakePrimary = () => useResumeAction(makePrimary)
export const usePublishResume = () => useResumeAction(publishResume)
export const useUnpublishResume = () => useResumeAction(unpublishResume)
export const useArchiveResume = () => useResumeAction(archiveResume)
export const useCopyResume = () => useResumeAction(copyResume)
export const useDeleteResume = () => useResumeAction(deleteResume)
export function useFavoriteVacancies(enabled = true) { return useQuery({ queryKey: ['candidate', 'favorites'], queryFn: getFavoriteVacancies, enabled }) }
export function useFavoriteVacancyRemove() { const client = useQueryClient(); return useMutation({ mutationFn: removeFavoriteVacancy, onSuccess: () => client.invalidateQueries({ queryKey: ['candidate', 'favorites'] }) }) }
export function useFavoriteVacancyMutation() { const client = useQueryClient(); return useMutation({ mutationFn: ({ vacancyId, favorite }: { vacancyId: string; favorite: boolean }) => favorite ? addFavoriteVacancy(vacancyId) : removeFavoriteVacancy(vacancyId), onSuccess: () => client.invalidateQueries({ queryKey: ['candidate', 'favorites'] }) }) }
export function useVacancyHistory(enabled = true) { return useQuery({ queryKey: ['candidate', 'history'], queryFn: getVacancyHistory, enabled }) }
export function useRecordVacancyView() { return useMutation({ mutationFn: recordVacancyView }) }
export function useVacancyHistoryMutations() { const client = useQueryClient(); const invalidate = () => client.invalidateQueries({ queryKey: ['candidate', 'history'] }); return { remove: useMutation({ mutationFn: removeVacancyHistory, onSuccess: invalidate }), clear: useMutation({ mutationFn: clearVacancyHistory, onSuccess: invalidate }) } }
export function useSavedSearches(enabled = true) { return useQuery({ queryKey: ['candidate', 'saved-searches'], queryFn: getSavedSearches, enabled }) }
export function useSavedSearchMutations() { const client = useQueryClient(); const invalidate = () => client.invalidateQueries({ queryKey: ['candidate', 'saved-searches'] }); return { create: useMutation({ mutationFn: createSavedSearch, onSuccess: invalidate }), update: useMutation({ mutationFn: updateSavedSearch, onSuccess: invalidate }), remove: useMutation({ mutationFn: deleteSavedSearch, onSuccess: invalidate }) } }
export function useProfileCompleteness(resumeId?: string) { const userId = useCurrentUserId(); return useQuery({ queryKey: ['candidate', userId, 'completeness', resumeId], queryFn: () => getProfileCompleteness(resumeId) }) }
