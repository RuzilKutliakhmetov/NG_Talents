import {
	type VacancyListParams,
	type VacancySearchParams,
} from '@/types/vacancies.interface'
import {
	createVacanciesUrl,
	parseVacancySearchParams,
} from '@features/vacancies/helpers'
import { useRouter } from 'next/navigation'
import { useCallback, useRef, useState } from 'react'

export function useVacancyFilters(initialSearchParams: VacancySearchParams) {
	const router = useRouter()
	const [filters, setFilters] = useState(() =>
		parseVacancySearchParams(initialSearchParams),
	)
	const filtersRef = useRef(filters)

	const apply = useCallback(
		(next: VacancyListParams) => {
			filtersRef.current = next
			setFilters(next)
			router.replace(createVacanciesUrl(next), { scroll: false })
		},
		[router],
	)
	const updateFilters = useCallback(
		(updates: Partial<VacancyListParams>) =>
			apply({ ...filtersRef.current, ...updates, page: 1 }),
		[apply],
	)
	const changePage = useCallback(
		(page: number) => apply({ ...filtersRef.current, page }),
		[apply],
	)
	const resetFilters = useCallback(
		() => apply(parseVacancySearchParams({})),
		[apply],
	)

	function applySavedSearch(updates: Partial<VacancyListParams>) {
		const { limit, sort, direction } = filtersRef.current
		apply({ limit, sort, direction, ...updates, page: 1 })
	}

	return { filters, updateFilters, changePage, resetFilters, applySavedSearch }
}
