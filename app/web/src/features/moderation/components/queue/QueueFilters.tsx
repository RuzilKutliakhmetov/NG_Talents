import {
	EMPLOYMENT_TYPES,
	VACANCY_REGIONS,
} from '@/constants/vacancies.constants'
import { getEmploymentLabel, getRegionLabel } from '@features/vacancies/helpers'
import { groups } from '@features/moderation/helpers'
import { ArrowDownUp, ListFilter, Search } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

export function QueueFilters({
	params,
	go,
	limit,
}: {
	params: URLSearchParams
	go: (changes: Record<string, string>) => void
	limit: number
}) {
	const router = useRouter()
	const [filters, toggle] = useState(false)
	const extra = [
		'locationRegion',
		'employmentType',
		'from',
		'to',
		'employerId',
		'status',
	].filter(k => params.has(k)).length
	return (
		<form
			key={params.toString()}
			className='my-3 flex flex-wrap items-center gap-2.5 rounded-xl border bg-white p-3'
			onSubmit={e => {
				e.preventDefault()
				const fd = new FormData(e.currentTarget)
				if (
					fd.get('from') &&
					fd.get('to') &&
					String(fd.get('from')) > String(fd.get('to'))
				) {
					toast.error('Начало периода не может быть позже окончания')
					return
				}
				go({
					...Object.fromEntries(
						Array.from(fd, ([k, v]) => [k, String(v).trim()]),
					),
					page: '',
				})
			}}
		>
			<div className='flex min-h-11 min-w-40 flex-1 items-center gap-2 rounded-lg border px-3 text-slate-500 max-sm:basis-full'>
				<button
					className='rounded p-1 text-sky-700 hover:bg-sky-50'
					type='submit'
					aria-label='Искать'
				>
					<Search />
				</button>
				<input
					className='min-w-0 w-full border-0 bg-transparent outline-none placeholder:text-muted-foreground'
					name='search'
					maxLength={200}
					aria-label='Поиск по вакансиям'
					defaultValue={params.get('search') || ''}
					placeholder='Название, ID или компания'
				/>
			</div>
			<button
				className='min-h-11 rounded-lg border bg-white px-3 font-semibold text-foreground hover:bg-sky-50'
				type='button'
				aria-expanded={filters}
				onClick={() => toggle(!filters)}
			>
				<ListFilter />
				Фильтры {extra || ''}
			</button>
			<label className='flex min-h-11 items-center gap-2 rounded-lg border bg-white px-3 font-semibold text-foreground'>
				<ArrowDownUp />
				<select
					className='min-w-0 cursor-pointer bg-transparent outline-none'
					name='direction'
					aria-label='Сортировка'
					defaultValue={params.get('direction') || 'asc'}
					onChange={e => e.target.form?.requestSubmit()}
				>
					<option value='asc'>Сначала старые</option>
					<option value='desc'>Сначала новые</option>
				</select>
			</label>
			<button
				className='rounded-lg px-3 py-2 font-semibold text-sky-700 hover:bg-slate-100'
				type='button'
				onClick={() => {
					toggle(false)
					router.push('/moderator/inbox?limit=' + limit)
				}}
			>
				Сбросить
			</button>
			{filters && (
				<div className='flex w-full flex-wrap items-center gap-2'>
					<select
						className='min-h-11 max-w-full rounded-lg border bg-white px-3 text-foreground'
						name='locationRegion'
						aria-label='Регион'
						defaultValue={params.get('locationRegion') || ''}
					>
						<option value=''>Все регионы</option>
						{VACANCY_REGIONS.map(k => (
							<option key={k} value={k}>
								{getRegionLabel(k)}
							</option>
						))}
					</select>
					<select
						className='min-h-11 max-w-full rounded-lg border bg-white px-3 text-foreground'
						name='employmentType'
						aria-label='Занятость'
						defaultValue={params.get('employmentType') || ''}
					>
						<option value=''>Любая занятость</option>
						{EMPLOYMENT_TYPES.map(k => (
							<option key={k} value={k}>
								{getEmploymentLabel(k)}
							</option>
						))}
					</select>
					<label className='flex items-center gap-2 font-medium text-foreground'>
						С{' '}
						<input
							className='min-h-11 rounded-lg border bg-white px-3'
							type='date'
							name='from'
							defaultValue={params.get('from') || ''}
						/>
					</label>
					<label className='flex items-center gap-2 font-medium text-foreground'>
						По{' '}
						<input
							className='min-h-11 rounded-lg border bg-white px-3'
							type='date'
							name='to'
							defaultValue={params.get('to') || ''}
						/>
					</label>
					<select
						className='min-h-11 max-w-full rounded-lg border bg-white px-3 text-foreground'
						name='group'
						aria-label='Группа'
						defaultValue={params.get('group') || ''}
					>
						<option value=''>Все статусы</option>
						{Object.entries(groups).map(([k, label]) => (
							<option value={k} key={k}>
								{label}
							</option>
						))}
					</select>
					<button className='min-h-11 rounded-lg bg-sky-700 px-4 font-semibold text-white hover:bg-sky-800'>
						Применить
					</button>
				</div>
			)}
		</form>
	)
}
