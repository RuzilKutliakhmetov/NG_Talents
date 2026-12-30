import type {
	PublicCompany,
	Overview,
	EmployerCompany,
	EmployerCompanyCreateInput,
	EmployerCompanyUpdateInput,
	ManagedVacancy,
	ManagedVacancyList,
	VacancyManagementQuery,
	VacancyStatusAction,
	VacancyWriteInput,
	VacancyWriteUpdateInput,
} from '@/types/employer.interface'
import { axiosClassic, axiosWithAuth } from '@/api/api.interceptors'
import { API_URL } from '@/config/api.config'



class EmployerService {
	public async getEmployerCompany(id: string) {
		const { data } = await axiosWithAuth<EmployerCompany>({
			url: API_URL.employer(`/${encodeURIComponent(id)}`),
			method: 'GET',
		})
		return data
	}

	public async createEmployerCompany(input: EmployerCompanyCreateInput) {
		const { data } = await axiosWithAuth<EmployerCompany>({
			url: API_URL.employer(),
			method: 'POST',
			data: input,
		})
		return data
	}

	public async updateEmployerCompany(
		id: string,
		input: EmployerCompanyUpdateInput,
	) {
		const { data } = await axiosWithAuth<EmployerCompany>({
			url: API_URL.employer(`/${encodeURIComponent(id)}`),
			method: 'PATCH',
			data: input,
		})
		return data
	}

	public async getManagedVacancies(
		employerId: string,
		query: VacancyManagementQuery,
	) {
		const { data } = await axiosWithAuth<ManagedVacancyList>({
			url: API_URL.employer(`/${encodeURIComponent(employerId)}/vacancies`),
			method: 'GET',
			params: query,
		})
		return data
	}

	public async getManagedVacancy(employerId: string, vacancyId: string) {
		const { data } = await axiosWithAuth<ManagedVacancy>({
			url: API_URL.employer(
				`/${encodeURIComponent(employerId)}/vacancies/${encodeURIComponent(vacancyId)}`,
			),
			method: 'GET',
		})
		return data
	}

	public async createManagedVacancy(
		employerId: string,
		input: VacancyWriteInput,
	) {
		const { data } = await axiosWithAuth<ManagedVacancy>({
			url: API_URL.employer(`/${encodeURIComponent(employerId)}/vacancies`),
			method: 'POST',
			data: input,
		})
		return data
	}

	public async updateManagedVacancy(
		employerId: string,
		vacancyId: string,
		input: VacancyWriteUpdateInput,
	) {
		const { data } = await axiosWithAuth<ManagedVacancy>({
			url: API_URL.employer(
				`/${encodeURIComponent(employerId)}/vacancies/${encodeURIComponent(vacancyId)}`,
			),
			method: 'PATCH',
			data: input,
		})
		return data
	}

	public async transitionManagedVacancy(
		employerId: string,
		vacancyId: string,
		action: VacancyStatusAction,
		employerReply?: string,
	) {
		if (action === 'archive') {
			const { data } = await axiosWithAuth<ManagedVacancy>({
				url: API_URL.employer(
					`/${encodeURIComponent(employerId)}/vacancies/${encodeURIComponent(vacancyId)}`,
				),
				method: 'DELETE',
			})
			return data
		}

		const { data } = await axiosWithAuth<ManagedVacancy>({
			url: API_URL.employer(
				`/${encodeURIComponent(employerId)}/vacancies/${encodeURIComponent(vacancyId)}/${action}`,
			),
			method: 'POST',
			data:
				action === 'submit' && employerReply?.trim()
					? { employerReply: employerReply.trim() }
					: undefined,
		})
		return data
	}

	public async getPublicCompany(id: string) {
		const { data } = await axiosClassic<PublicCompany>({
			method: 'GET',
			url: API_URL.publicEmployers(`/${encodeURIComponent(id)}`),
		})
		return data
	}

	public async getDashboard(
		id: string,
		params: { days: number | string; timeZone: string },
	) {
		const { data } = await axiosWithAuth<Overview>({
			method: 'GET',
			url: API_URL.employer(`/${encodeURIComponent(id)}/dashboard`),
			params,
		})
		return data
	}
}

export const employerService = new EmployerService()
