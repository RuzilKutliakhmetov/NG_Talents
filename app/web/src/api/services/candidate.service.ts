import type {
	Interview,
	Recommendations,
	ResumeStatistics,
	CandidateProfile,
	CandidateProfileCreateInput,
	CandidateProfileUpdateInput,
	StructuredResume,
	StructuredResumeInput,
} from '@/types/candidate.interface'
import { axiosWithAuth } from '@/api/api.interceptors'
import { API_URL } from '@/config/api.config'

class CandidateService {
	public async getCandidateProfile(): Promise<CandidateProfile> {
		const { data } = await axiosWithAuth<CandidateProfile>({
			url: API_URL.candidate('/profile'),
			method: 'GET',
		})
		return data
	}

	public async createCandidateProfile(
		input: CandidateProfileCreateInput,
	): Promise<CandidateProfile> {
		const { data } = await axiosWithAuth<CandidateProfile>({
			url: API_URL.candidate('/profile'),
			method: 'POST',
			data: input,
		})
		return data
	}

	public async updateCandidateProfile(
		input: CandidateProfileUpdateInput,
	): Promise<CandidateProfile> {
		const { data } = await axiosWithAuth<CandidateProfile>({
			url: API_URL.candidate('/profile'),
			method: 'PATCH',
			data: input,
		})
		return data
	}

	public async getStructuredResumes(): Promise<StructuredResume[]> {
		const { data } = await axiosWithAuth<StructuredResume[]>({
			url: API_URL.candidate('/resumes'),
			method: 'GET',
		})
		return data
	}

	public async getStructuredResume(id: string): Promise<StructuredResume> {
		const { data } = await axiosWithAuth<StructuredResume>({
			url: API_URL.candidate(`/resumes/${encodeURIComponent(id)}`),
			method: 'GET',
		})
		return data
	}

	public async createStructuredResume(
		input: StructuredResumeInput,
	): Promise<StructuredResume> {
		const { data } = await axiosWithAuth<StructuredResume>({
			url: API_URL.candidate('/resumes/structured'),
			method: 'POST',
			data: input,
		})
		return data
	}

	public async updateStructuredResume(
		id: string,
		input: StructuredResumeInput,
	): Promise<StructuredResume> {
		const { data } = await axiosWithAuth<StructuredResume>({
			url: API_URL.candidate(`/resumes/${encodeURIComponent(id)}/structured`),
			method: 'PATCH',
			data: input,
		})
		return data
	}

	public async publishResume(id: string): Promise<StructuredResume> {
		const { data } = await axiosWithAuth<StructuredResume>({
			url: API_URL.candidate(`/resumes/${encodeURIComponent(id)}/publish`),
			method: 'POST',
		})
		return data
	}

	public async unpublishResume(id: string): Promise<StructuredResume> {
		const { data } = await axiosWithAuth<StructuredResume>({
			url: API_URL.candidate(`/resumes/${encodeURIComponent(id)}/unpublish`),
			method: 'POST',
		})
		return data
	}

	public async archiveResume(id: string): Promise<StructuredResume> {
		const { data } = await axiosWithAuth<StructuredResume>({
			url: API_URL.candidate(`/resumes/${encodeURIComponent(id)}/archive`),
			method: 'POST',
		})
		return data
	}

	public async copyResume(id: string): Promise<StructuredResume> {
		const { data } = await axiosWithAuth<StructuredResume>({
			url: API_URL.candidate(`/resumes/${encodeURIComponent(id)}/copy`),
			method: 'POST',
		})
		return data
	}

	public async deleteResume(id: string): Promise<{ success: true }> {
		const { data } = await axiosWithAuth<{ success: true }>({
			url: API_URL.candidate(`/resumes/${encodeURIComponent(id)}`),
			method: 'DELETE',
		})
		return data
	}

	public async downloadResumePdf(id: string): Promise<Blob> {
		const { data } = await axiosWithAuth<Blob>({
			url: API_URL.candidate(`/resumes/${encodeURIComponent(id)}/pdf`),
			method: 'GET',
			responseType: 'blob',
		})
		return data
	}

	public async getFavoriteVacancies() {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate('/favorites'),
			method: 'GET',
		})
		return data
	}

	public async addFavoriteVacancy(id: string) {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate(`/favorites/${encodeURIComponent(id)}`),
			method: 'POST',
		})
		return data
	}

	public async removeFavoriteVacancy(id: string) {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate(`/favorites/${encodeURIComponent(id)}`),
			method: 'DELETE',
		})
		return data
	}

	public async getVacancyHistory() {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate('/history'),
			method: 'GET',
		})
		return data
	}

	public async recordVacancyView(id: string) {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate(`/history/${encodeURIComponent(id)}`),
			method: 'POST',
		})
		return data
	}

	public async removeVacancyHistory(id: string) {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate(`/history/${encodeURIComponent(id)}`),
			method: 'DELETE',
		})
		return data
	}

	public async clearVacancyHistory() {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate('/history'),
			method: 'DELETE',
		})
		return data
	}

	public async getSavedSearches() {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate('/saved-searches'),
			method: 'GET',
		})
		return data
	}

	public async createSavedSearch(input: {
		name?: string
		filters: Record<string, unknown>
		enabled?: boolean
		frequency?: 'IMMEDIATE' | 'DAILY' | 'WEEKLY'
	}) {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate('/saved-searches'),
			method: 'POST',
			data: input,
		})
		return data
	}

	public async updateSavedSearch({
		id,
		...input
	}: {
		id: string
		name?: string
		filters: Record<string, unknown>
		enabled?: boolean
		frequency?: 'IMMEDIATE' | 'DAILY' | 'WEEKLY'
	}) {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate(`/saved-searches/${encodeURIComponent(id)}`),
			method: 'PATCH',
			data: input,
		})
		return data
	}

	public async deleteSavedSearch(id: string) {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate(`/saved-searches/${encodeURIComponent(id)}`),
			method: 'DELETE',
		})
		return data
	}

	public async getProfileCompleteness(resumeId?: string) {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate('/profile/completeness'),
			method: 'GET',
			params: resumeId ? { resumeId } : undefined,
		})
		return data
	}

	public async makePrimary(id: string) {
		const { data } = await axiosWithAuth({
			url: API_URL.candidate(`/resumes/${encodeURIComponent(id)}/primary`),
			method: 'POST',
		})
		return data
	}

	public async getInterviews() {
		const { data } = await axiosWithAuth<Interview[]>({
			method: 'GET',
			url: API_URL.candidate('/calendar/interviews'),
		})
		return data
	}

	public async getStatistics(
		id: string,
		params: { days: string } | { from: string; to: string },
	) {
		const { data } = await axiosWithAuth<ResumeStatistics>({
			method: 'GET',
			url: API_URL.candidate(
				id ? `/statistics/resumes/${encodeURIComponent(id)}` : '/statistics',
			),
			params,
		})
		return data
	}

	public async getRecommendations(params: {
		resumeId?: string
		hidden: boolean
	}) {
		const { data } = await axiosWithAuth<Recommendations>({
			method: 'GET',
			url: API_URL.candidate('/recommendations'),
			params,
		})
		return data
	}

	public async getMatch(id: string) {
		const { data } = await axiosWithAuth<{
			score: number
			reasons: string[]
			missing: string[]
		}>({
			method: 'GET',
			url: API_URL.candidate(
				`/recommendations/${encodeURIComponent(id)}/match`,
			),
		})
		return data
	}

	public async setRecommendationHidden(id: string, hidden: boolean) {
		await axiosWithAuth<void>({
			url: API_URL.candidate(`/recommendations/${encodeURIComponent(id)}/hide`),
			method: hidden ? 'POST' : 'DELETE',
		})
	}
}

export const candidateService = new CandidateService()
