import {
	CERTIFICATION_TYPES,
	EMPLOYMENT_TYPES,
	VACANCY_REGIONS,
	WORK_FORMATS,
} from '@/constants/vacancies.constants'
import {
	type VacancyListParams,
	type VacancySearchParams,
	type VacancySort,
} from '@/types/vacancies.interface'

const sortValues: VacancySort[] = ['createdAt', 'salaryMin', 'salaryMax']

function firstValue(value: string | string[] | undefined): string | undefined {
	return Array.isArray(value) ? value[0] : value
}

function enumValue<T extends string>(
	value: string | undefined,
	allowed: readonly T[],
): T | undefined {
	return value && allowed.includes(value as T) ? (value as T) : undefined
}

function integerValue(value: string | undefined): number | undefined {
	if (!value || !/^\d+$/.test(value)) return undefined
	const parsed = Number(value)
	return Number.isSafeInteger(parsed) ? parsed : undefined
}

export function parseVacancySearchParams(
	searchParams: VacancySearchParams,
): VacancyListParams {
	const salaryRange = parseSalaryRange(searchParams)
	const page = integerValue(firstValue(searchParams.page))
	const limit = integerValue(firstValue(searchParams.limit))
	const sort = enumValue(firstValue(searchParams.sort), sortValues)

	return {
		title: firstValue(searchParams.title)?.trim() || undefined,
		employmentType: enumValue(
			firstValue(searchParams.employmentType),
			EMPLOYMENT_TYPES,
		),
		locationRegion: enumValue(
			firstValue(searchParams.locationRegion),
			VACANCY_REGIONS,
		),
		locationCity: firstValue(searchParams.locationCity)?.trim() || undefined,
		workFormat: enumValue(firstValue(searchParams.workFormat), WORK_FORMATS),
		...salaryRange,
		certification: enumValue(
			firstValue(searchParams.certification),
			CERTIFICATION_TYPES,
		),
		page: page && page > 0 ? page : 1,
		limit: limit && limit >= 1 && limit <= 50 ? limit : 20,
		sort: sort ?? 'createdAt',
		direction: firstValue(searchParams.direction) === 'asc' ? 'asc' : 'desc',
	}
}

export function hasInvalidSalaryRange(
	searchParams: VacancySearchParams,
): boolean {
	return parseSalaryRange(searchParams) === null
}

function parseSalaryRange(searchParams: VacancySearchParams) {
	const rawMin = firstValue(searchParams.salaryMin)
	const rawMax = firstValue(searchParams.salaryMax)
	const min = integerValue(rawMin)
	const max = integerValue(rawMax)

	const invalid =
		(rawMin !== undefined && min === undefined) ||
		(rawMax !== undefined && max === undefined) ||
		(min !== undefined && max !== undefined && min > max)
	return invalid ? null : { salaryMin: min, salaryMax: max }
}

export function serializeVacancySearchParams(
	params: VacancyListParams,
): string {
	const search = new URLSearchParams()
	if (params.title) search.set('title', params.title)
	if (params.employmentType) search.set('employmentType', params.employmentType)
	if (params.locationRegion) search.set('locationRegion', params.locationRegion)
	if (params.locationCity) search.set('locationCity', params.locationCity)
	if (params.workFormat) search.set('workFormat', params.workFormat)
	if (params.salaryMin !== undefined)
		search.set('salaryMin', String(params.salaryMin))
	if (params.salaryMax !== undefined)
		search.set('salaryMax', String(params.salaryMax))
	if (params.certification) search.set('certification', params.certification)
	if (params.page > 1) search.set('page', String(params.page))
	if (params.limit !== 20) search.set('limit', String(params.limit))
	if (params.sort !== 'createdAt') search.set('sort', params.sort)
	if (params.direction !== 'desc') search.set('direction', params.direction)
	return search.toString()
}

export function getSearchParamsSignature(searchParams: VacancySearchParams) {
	return Object.keys(searchParams)
		.sort()
		.map(key => {
			const value = searchParams[key]
			return `${encodeURIComponent(key)}=${encodeURIComponent(
				Array.isArray(value) ? value.join(',') : (value ?? ''),
			)}`
		})
		.join('&')
}

export function createVacanciesUrl(params: VacancyListParams) {
	const query = serializeVacancySearchParams(params)
	return query ? `/vacancies?${query}` : '/vacancies'
}
