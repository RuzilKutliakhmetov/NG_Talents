import type {
	ApplicationHistoryEntry,
	ApplicationListResponse,
	ApplicationStatusInput,
	CandidateApplication,
	CandidateApplicationDetail,
	CandidateApplicationQuery,
	CandidateApplicationResult,
	CreateApplicationInput,
	EmployerApplication,
	EmployerApplicationDetail,
	EmployerApplicationQuery,
	Application,
} from '@/types/applications.interface'
import type { CandidateResumeSummary } from '@/types/candidate.interface'
import { axiosWithAuth } from '@/api/api.interceptors'
import { API_URL } from '@/config/api.config'

class ApplicationsService {
	public async createApplication(input: CreateApplicationInput) {
		const { data } = await axiosWithAuth<CandidateApplicationResult>({
			url: API_URL.applications(),
			method: 'POST',
			data: input,
		})
		return data
	}

	public async getCandidateApplications(query: CandidateApplicationQuery) {
		const { data } = await axiosWithAuth<
			ApplicationListResponse<CandidateApplication>
		>({ url: API_URL.applications('/my'), method: 'GET', params: query })
		return data
	}

	public async getCandidateApplication(id: string) {
		const { data } = await axiosWithAuth<CandidateApplicationDetail>({
			url: API_URL.applications(`/${encodeURIComponent(id)}`),
			method: 'GET',
		})
		return data
	}

	public async withdrawCandidateApplication(id: string) {
		const { data } = await axiosWithAuth<CandidateApplicationResult>({
			url: API_URL.applications(`/${encodeURIComponent(id)}/withdraw`),
			method: 'POST',
		})
		return data
	}

	public async getCandidateApplicationHistory(id: string) {
		const { data } = await axiosWithAuth<ApplicationHistoryEntry[]>({
			url: API_URL.applications(`/${encodeURIComponent(id)}/history`),
			method: 'GET',
		})
		return data
	}

	public async getCandidateResumes() {
		const { data } = await axiosWithAuth<CandidateResumeSummary[]>({
			url: API_URL.candidate('/resumes'),
			method: 'GET',
		})
		return data
	}

	public async getEmployerApplications(
		employerId: string,
		query: EmployerApplicationQuery,
	) {
		const { data } = await axiosWithAuth<
			ApplicationListResponse<EmployerApplication>
		>({
			url: API_URL.employer(`/${encodeURIComponent(employerId)}/applications`),
			method: 'GET',
			params: query,
		})
		return data
	}

	public async getEmployerApplication(
		employerId: string,
		applicationId: string,
	) {
		const { data } = await axiosWithAuth<EmployerApplicationDetail>({
			url: API_URL.employer(
				`/${encodeURIComponent(employerId)}/applications/${encodeURIComponent(applicationId)}`,
			),
			method: 'GET',
		})
		return data
	}

	public async getEmployerApplicationResume(
		employerId: string,
		applicationId: string,
	) {
		const { data } = await axiosWithAuth<{
			resumeSnapshot: Record<string, unknown>
			resume: CandidateResumeSummary | null
		}>({
			url: API_URL.employer(
				`/${encodeURIComponent(employerId)}/applications/${encodeURIComponent(applicationId)}/resume`,
			),
			method: 'GET',
		})
		return data
	}

	public async markEmployerApplicationViewed(
		employerId: string,
		applicationId: string,
	) {
		const { data } = await axiosWithAuth<Application>({
			url: API_URL.employer(
				`/${encodeURIComponent(employerId)}/applications/${encodeURIComponent(applicationId)}/view`,
			),
			method: 'POST',
		})
		return data
	}

	public async updateEmployerApplicationStatus(
		employerId: string,
		applicationId: string,
		input: ApplicationStatusInput,
	) {
		const { data } = await axiosWithAuth<Application>({
			url: API_URL.employer(
				`/${encodeURIComponent(employerId)}/applications/${encodeURIComponent(applicationId)}/status`,
			),
			method: 'POST',
			data: input,
		})
		return data
	}

	public async updateEmployerApplicationComment(
		employerId: string,
		applicationId: string,
		comment: string,
	) {
		const { data } = await axiosWithAuth<Application>({
			url: API_URL.employer(
				`/${encodeURIComponent(employerId)}/applications/${encodeURIComponent(applicationId)}/comment`,
			),
			method: 'PATCH',
			data: { comment },
		})
		return data
	}

	public async getEmployerApplicationHistory(
		employerId: string,
		applicationId: string,
	) {
		const { data } = await axiosWithAuth<ApplicationHistoryEntry[]>({
			url: API_URL.employer(
				`/${encodeURIComponent(employerId)}/applications/${encodeURIComponent(applicationId)}/history`,
			),
			method: 'GET',
		})
		return data
	}

	public async recordResumeView(employerId: string, applicationId: string) {
		await axiosWithAuth<void>({
			url: API_URL.employer(
				`/${encodeURIComponent(employerId)}/applications/${encodeURIComponent(applicationId)}/resume/view`,
			),
			method: 'POST',
		})
	}
}

export const applicationsService = new ApplicationsService()
