import { Button } from '@/components/ui/Button'
import { type VacancyListParams } from '@/types/vacancies.interface'
import {
	getCertificationLabel,
	getEmploymentLabel,
	getRegionLabel,
	getWorkFormatLabel,
} from '@features/vacancies/helpers'
import Link from 'next/link'

interface VacancySearchHeaderProps {
	filters: VacancyListParams
	updateFilters: (changes: Partial<VacancyListParams>) => void
	resetFilters: () => void
}
export function VacancySearchHeader({
	filters,
	updateFilters,
	resetFilters,
}: VacancySearchHeaderProps) {
	const chips = [
		['title', filters.title],
		['locationCity', filters.locationCity],
		[
			'locationRegion',
			filters.locationRegion && getRegionLabel(filters.locationRegion),
		],
		[
			'employmentType',
			filters.employmentType && getEmploymentLabel(filters.employmentType),
		],
		[
			'workFormat',
			filters.workFormat && getWorkFormatLabel(filters.workFormat),
		],
		[
			'certification',
			filters.certification && getCertificationLabel(filters.certification),
		],
		['salaryMin', filters.salaryMin != null && 'От ' + filters.salaryMin],
		['salaryMax', filters.salaryMax != null && 'До ' + filters.salaryMax],
	] as const
	return (
		<header className='border-b bg-card'>
			<div className='mx-auto max-w-340 px-4 py-6 sm:px-6'>
				<div className='mb-4 text-sm text-muted-foreground'>
					<Link href='/' className='hover:text-primary'>
						NG Talents
					</Link>{' '}
					/ Вакансии / Поиск
				</div>
				<form
					role='search'
					className='grid gap-3 md:grid-cols-[1fr_25%_auto]'
					onSubmit={event => {
						event.preventDefault()
						const fields = new FormData(event.currentTarget)
						updateFilters({
							title: String(fields.get('title')).trim() || undefined,
							locationCity:
								String(fields.get('locationCity')).trim() || undefined,
						})
					}}
				>
					<input
						className='h-12 min-w-0 rounded-xl border border-input px-4 focus-visible:ring-2 focus-visible:ring-ring'
						name='title'
						defaultValue={filters.title}
						placeholder='Должность'
						aria-label='Должность'
					/>
					<input
						className='h-12 min-w-0 rounded-xl border border-input px-4 focus-visible:ring-2 focus-visible:ring-ring'
						name='locationCity'
						defaultValue={filters.locationCity}
						placeholder='Любой город'
						aria-label='Город'
					/>
					<Button type='submit' className='h-12 px-6'>
						Найти вакансии
					</Button>
				</form>
				{chips.some(([, label]) => label) && (
					<div className='mt-3 flex flex-wrap items-center gap-2'>
						{chips.map(
							([key, label]) =>
								label && (
									<button
										type='button'
										key={key}
										aria-label={'Убрать фильтр ' + label}
										className='max-w-full rounded-lg bg-secondary px-3 py-1 text-sm wrap-anywhere text-secondary-foreground hover:underline'
										onClick={() => updateFilters({ [key]: undefined })}
									>
										{label} ×
									</button>
								),
						)}
						<Button variant='link' size='sm' onClick={resetFilters}>
							Сбросить
						</Button>
					</div>
				)}
			</div>
		</header>
	)
}
