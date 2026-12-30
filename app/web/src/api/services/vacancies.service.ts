import type {
	Job,
	PublicVacancy,
	VacancyListParams,
	VacancyListResponse,
} from '@/types/vacancies.interface'
import { axiosClassic } from '@/api/api.interceptors'
import { API_URL } from '@/config/api.config'

class VacanciesService {
	public async getPublicVacancies(
		params: VacancyListParams,
	): Promise<VacancyListResponse> {
		const { data } = await axiosClassic<VacancyListResponse>({
			url: API_URL.vacancies(),
			method: 'GET',
			params,
		})
		return data
	}

	public async getPublicVacancy(id: string): Promise<PublicVacancy> {
		const { data } = await axiosClassic<PublicVacancy>({
			url: API_URL.vacancies(`/${encodeURIComponent(id)}`),
			method: 'GET',
		})
		return data
	}

	public async getHighlights() {
		const { data } = await axiosClassic<{
			items: Job[]
			counts: Record<string, number>
		}>({
			method: 'GET',
			url: API_URL.vacancies('/highlights'),
		})
		return data
	}
}
export const vacanciesService = new VacanciesService()
