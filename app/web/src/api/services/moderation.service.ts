import type { ManagedVacancyList } from '@/types/employer.interface'
import type { QueueResult } from '@/types/moderation-queue.interface'
import type {
	ModerationAuditPage,
	ModerationQueueQuery,
	ReviewVacancy,
} from '@/types/moderation.interface'
import { axiosWithAuth } from '@/api/api.interceptors'
import { API_URL } from '@/config/api.config'

class ModerationService {
	public async fetchWorkspaceQueue(
		params: URLSearchParams,
		signal: AbortSignal,
	) {
		const { data } = await axiosWithAuth<QueueResult>({
			url: API_URL.moderation('/vacancies'),
			method: 'GET',
			params,
			signal,
		})
		return data
	}

	public async getModerationQueue(
		query: ModerationQueueQuery,
	): Promise<ManagedVacancyList> {
		const { data } = await axiosWithAuth<ManagedVacancyList>({
			url: API_URL.moderation('/vacancies'),
			method: 'GET',
			params: query,
		})
		return data
	}

	public async getVacancyModerationAudit(
		vacancyId: string,
		page = 1,
		limit = 20,
	): Promise<ModerationAuditPage> {
		const { data } = await axiosWithAuth<ModerationAuditPage>({
			url: API_URL.moderation(
				`/vacancies/${encodeURIComponent(vacancyId)}/audit`,
			),
			method: 'GET',
			params: { page, limit },
		})
		return data
	}

	public async getRules() {
		const { data } = await axiosWithAuth<{
			checklist: string[]
			reasons: Record<string, Record<string, string>>
		}>({
			method: 'GET',
			url: API_URL.moderation('/vacancies/rules'),
		})
		return data
	}

	public async getCapabilities() {
		const { data } = await axiosWithAuth<unknown>({
			method: 'GET',
			url: API_URL.moderation('/vacancies/capabilities'),
		})
		return data
	}

	public async getSection<T>(
		resource: string,
		params: URLSearchParams,
		signal: AbortSignal,
	) {
		const { data } = await axiosWithAuth<T>({
			method: 'GET',
			url: API_URL.moderation(`/${resource}`),
			params,
			signal,
		})
		return data
	}

	public async getReview(id: string) {
		const { data } = await axiosWithAuth<ReviewVacancy>({
			method: 'GET',
			url: API_URL.moderation(`/vacancies/${encodeURIComponent(id)}`),
		})
		return data
	}

	public async getVersions<T>(
		id: string,
		params:
			| { base: number; target: number }
			| { page: number }
			| { roundId: string | null }
			| null,
	) {
		const { data } = await axiosWithAuth<T>({
			method: 'GET',
			url: API_URL.moderation(`/vacancies/${encodeURIComponent(id)}/versions`),
			params,
		})
		return data
	}

	public async getNeighbors<T>(id: string, params: object) {
		const { data } = await axiosWithAuth<T>({
			method: 'GET',
			url: API_URL.moderation(`/vacancies/${encodeURIComponent(id)}/neighbors`),
			params,
		})
		return data
	}

	public async submitCommand(
		id: string,
		path: string,
		data: object,
		patch = false,
	) {
		await axiosWithAuth<void>({
			url: API_URL.moderation(`/vacancies/${encodeURIComponent(id)}/${path}`),
			method: patch ? 'PATCH' : 'POST',
			data,
		})
	}
}

export const moderationService = new ModerationService()
