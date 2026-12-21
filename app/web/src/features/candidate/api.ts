import { apiClient } from '@/lib/api/client'
import type { CandidateProfile, CandidateProfileCreateInput, CandidateProfileUpdateInput, StructuredResume, StructuredResumeInput } from './types'

export const getCandidateProfile = async (): Promise<CandidateProfile> => (await apiClient.get('/candidate/profile')).data
export const createCandidateProfile = async (input: CandidateProfileCreateInput): Promise<CandidateProfile> => (await apiClient.post('/candidate/profile', input)).data
export const updateCandidateProfile = async (input: CandidateProfileUpdateInput): Promise<CandidateProfile> => (await apiClient.patch('/candidate/profile', input)).data
export const getStructuredResumes = async (): Promise<StructuredResume[]> => (await apiClient.get('/candidate/resumes')).data
export const getStructuredResume = async (id: string): Promise<StructuredResume> => (await apiClient.get(`/candidate/resumes/${encodeURIComponent(id)}`)).data
export const createStructuredResume = async (input: StructuredResumeInput): Promise<StructuredResume> => (await apiClient.post('/candidate/resumes/structured', input)).data
export const updateStructuredResume = async (id: string, input: StructuredResumeInput): Promise<StructuredResume> => (await apiClient.patch(`/candidate/resumes/${encodeURIComponent(id)}/structured`, input)).data
export const publishResume = async (id: string): Promise<StructuredResume> => (await apiClient.post(`/candidate/resumes/${encodeURIComponent(id)}/publish`)).data
export const unpublishResume = async (id: string): Promise<StructuredResume> => (await apiClient.post(`/candidate/resumes/${encodeURIComponent(id)}/unpublish`)).data
export const archiveResume = async (id: string): Promise<StructuredResume> => (await apiClient.post(`/candidate/resumes/${encodeURIComponent(id)}/archive`)).data
export const copyResume = async (id: string): Promise<StructuredResume> => (await apiClient.post(`/candidate/resumes/${encodeURIComponent(id)}/copy`)).data
export const deleteResume = async (id: string): Promise<{ success: true }> => (await apiClient.delete(`/candidate/resumes/${encodeURIComponent(id)}`)).data
export const downloadResumePdf = async (id: string): Promise<Blob> => (await apiClient.get(`/candidate/resumes/${encodeURIComponent(id)}/pdf`, { responseType: 'blob' })).data
export const getFavoriteVacancies = async () => (await apiClient.get('/candidate/favorites')).data
export const addFavoriteVacancy = async (id: string) => (await apiClient.post(`/candidate/favorites/${id}`)).data
export const removeFavoriteVacancy = async (id: string) => (await apiClient.delete(`/candidate/favorites/${id}`)).data
export const getVacancyHistory = async () => (await apiClient.get('/candidate/history')).data
export const recordVacancyView = async (id: string) => (await apiClient.post(`/candidate/history/${id}`)).data
export const removeVacancyHistory = async (id: string) => (await apiClient.delete(`/candidate/history/${id}`)).data
export const clearVacancyHistory = async () => (await apiClient.delete('/candidate/history')).data
export const getSavedSearches = async () => (await apiClient.get('/candidate/saved-searches')).data
export const createSavedSearch = async (input: { name?: string; filters: Record<string, unknown>; enabled?: boolean; frequency?: 'IMMEDIATE' | 'DAILY' | 'WEEKLY' }) => (await apiClient.post('/candidate/saved-searches', input)).data
export const updateSavedSearch = async ({ id, ...input }: { id: string; name?: string; filters: Record<string, unknown>; enabled?: boolean; frequency?: 'IMMEDIATE' | 'DAILY' | 'WEEKLY' }) => (await apiClient.patch(`/candidate/saved-searches/${id}`, input)).data
export const deleteSavedSearch = async (id: string) => (await apiClient.delete(`/candidate/saved-searches/${id}`)).data
export const getProfileCompleteness = async (resumeId?: string) => (await apiClient.get('/candidate/profile/completeness', { params: resumeId ? { resumeId } : undefined })).data
export const makePrimary = async (id:string) => (await apiClient.post("/candidate/resumes/"+encodeURIComponent(id)+"/primary")).data
