import { getApiErrorStatus } from '@/api/api-error'
import { Button } from '@/components/ui/Button'
import { SavedSearches } from '@features/candidate/components'
import {
	type VacancyListParams,
	type VacancySearchParams,
} from '@/types/vacancies.interface'
import {
	createVacanciesUrl,
	hasInvalidSalaryRange,
} from '@features/vacancies/helpers'
import {
	usePublicVacancies,
	useVacancyFilters,
} from '@features/vacancies/hooks'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { VacancyEmptyState } from './VacancyEmptyState'
import { VacancyErrorState } from './VacancyErrorState'
import { VacancyFilters } from './VacancyFilters'
import { VacancyList } from './VacancyList'
import { VacancyListSkeleton } from './VacancyListSkeleton'
import { VacancyPagination } from './VacancyPagination'
import { VacancySearchHeader } from './VacancySearchHeader'

const pluralRules = new Intl.PluralRules('ru')

export function VacancyCatalog({
	initialSearchParams,
	expanded,
	toggleFilters,
}: {
	expanded: boolean
	toggleFilters: () => void
	initialSearchParams: VacancySearchParams
}) {
	const router = useRouter()
	const { filters, updateFilters, resetFilters, changePage, applySavedSearch } =
		useVacancyFilters(initialSearchParams)
	const vacanciesQuery = usePublicVacancies(filters)
	const data = vacanciesQuery.data

	useEffect(() => {
		if (!data) return
		const lastPage = Math.max(data.meta.totalPages, 1)
		if (filters.page > lastPage) {
			router.replace(createVacanciesUrl({ ...filters, page: lastPage }), {
				scroll: false,
			})
		}
	}, [data, filters, router])

	const status = vacanciesQuery.error
		? getApiErrorStatus(vacanciesQuery.error)
		: undefined
	const invalidSalary = hasInvalidSalaryRange(initialSearchParams)
	const total = data?.meta.total
	const plural = pluralRules.select(total ?? 0)
	const count =
		total === undefined
			? 'Поиск вакансий'
			: total +
				' ' +
				(plural === 'one'
					? 'вакансия'
					: plural === 'few'
						? 'вакансии'
						: 'вакансий')
	return (
		<main className='w-full flex-1'>
			<VacancySearchHeader
				filters={filters}
				updateFilters={updateFilters}
				resetFilters={resetFilters}
			/>
			<div className='mx-auto grid max-w-340 items-start gap-6 px-4 py-7 sm:px-6 lg:grid-cols-[17.25rem_minmax(0,1fr)]'>
				<Button
					type='button'
					className='lg:hidden'
					variant='outline'
					aria-expanded={expanded}
					aria-controls='catalog-filters'
					onClick={toggleFilters}
				>
					{expanded ? 'Скрыть фильтры' : 'Показать фильтры'}
				</Button>
				<aside
					id='catalog-filters'
					className={expanded ? 'min-w-0' : 'hidden min-w-0 lg:block'}
				>
					<VacancyFilters
						filters={filters}
						onChange={updateFilters}
						onReset={resetFilters}
						invalidSalaryFromUrl={invalidSalary}
					/>
					<SavedSearches filters={filters} onApply={applySavedSearch} />
				</aside>
				<section className='min-w-0' aria-live='polite'>
					<div className='mb-5 flex flex-wrap items-center justify-between gap-3'>
						<h1 className='text-2xl font-bold tracking-tight wrap-anywhere sm:text-3xl'>
							{filters.title && filters.title + ': '}
							{count}
						</h1>
						<select
							aria-label='Сортировка'
							className='h-10 rounded-lg border bg-card px-3 text-sm'
							value={filters.sort + ':' + filters.direction}
							onChange={event => {
								const [sort, direction] = event.target.value.split(':')
								updateFilters({
									sort: sort as VacancyListParams['sort'],
									direction: direction as VacancyListParams['direction'],
								})
							}}
						>
							{Object.entries({
								createdAt: 'Дата создания',
								salaryMin: 'Минимальный доход',
								salaryMax: 'Максимальный доход',
							}).map(([field, label]) =>
								['desc', 'asc'].map(order => (
									<option key={field + order} value={field + ':' + order}>
										{label} {order === 'desc' ? '↓' : '↑'}
									</option>
								)),
							)}
						</select>
					</div>
					{vacanciesQuery.isPending ? (
						<VacancyListSkeleton />
					) : vacanciesQuery.isError ? (
						<VacancyErrorState
							status={status}
							onRetry={() => void vacanciesQuery.refetch()}
						/>
					) : !data ? (
						<VacancyListSkeleton />
					) : data.items.length === 0 ? (
						<VacancyEmptyState onReset={resetFilters} />
					) : (
						<>
							<VacancyList vacancies={data.items} searchContext={filters} />
							<div className='mt-6'>
								<VacancyPagination meta={data.meta} onPageChange={changePage} />
							</div>
						</>
					)}
				</section>
			</div>
		</main>
	)
}
