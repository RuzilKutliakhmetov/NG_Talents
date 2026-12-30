import { Button } from '@/components/ui/Button'
import {
	APPLICATION_STATUSES,
	APPLICATION_STATUS_LABELS,
} from '@/constants/applications.constants'
import { useBoardVacancies } from '@features/applications/hooks'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ApplicationLane } from './ApplicationLane'

const columns = [
	{ title: 'Новые', filter: { status: 'NEW' }, color: 'bg-blue-600' },
	{
		title: 'На рассмотрении',
		filter: { stage: 'review' },
		color: 'bg-violet-600',
	},
	{
		title: 'Интервью',
		filter: { status: 'INTERVIEW' },
		color: 'bg-orange-500',
	},
	{ title: 'Оффер', filter: { status: 'OFFER' }, color: 'bg-emerald-600' },
] as const
const field =
	'h-10 min-w-0 max-w-full rounded-lg border border-input bg-card px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring'

export function ApplicationBoard({ employerId }: { employerId: string }) {
	const params = useSearchParams()
	const router = useRouter()
	const view = params.get('view') || (params.has('status') ? 'list' : 'board')
	const vacancyId = params.get('vacancyId') || undefined
	const search = params.get('search') || undefined
	const status = APPLICATION_STATUSES.find(s => s === params.get('status'))
	const active =
		columns.find(c => c.title === params.get('column')) ?? columns[0]
	function change(key: string, value: string) {
		const next = new URLSearchParams(params.toString())
		if (value) next.set(key, value)
		else next.delete(key)
		if (key === 'view') next.delete('status')
		router.replace('/employer/applications?' + next.toString(), {
			scroll: false,
		})
	}
	const vacancies = useBoardVacancies(employerId)
	const options = vacancies.data?.pages.flatMap(p => p.items) ?? []
	const filters = { vacancyId, search }
	return (
		<main className='mx-auto w-full max-w-340 flex-1 space-y-6 px-4 py-8 sm:px-6'>
			<Link
				href='/employer/vacancies'
				className='text-xs font-bold tracking-wider text-primary uppercase'
			>
				← Вакансии
			</Link>
			<div className='flex flex-wrap items-center justify-between gap-4'>
				<h1 className='text-4xl font-bold tracking-tight'>Кандидаты</h1>
				<div className='flex max-w-full flex-wrap gap-2'>
					<select
						className={field + ' w-80'}
						aria-label='Вакансия'
						value={vacancyId ?? ''}
						onChange={e => change('vacancyId', e.target.value)}
					>
						<option value=''>Все вакансии</option>
						{vacancyId && !options.some(o => o.id === vacancyId) && (
							<option value={vacancyId}>Выбранная вакансия</option>
						)}
						{options.map(o => (
							<option key={o.id} value={o.id}>
								{o.title}
							</option>
						))}
					</select>
					{vacancies.isError ? (
						<Button variant='outline' onClick={() => void vacancies.refetch()}>
							Повторить загрузку вакансий
						</Button>
					) : (
						vacancies.hasNextPage && (
							<Button
								variant='outline'
								disabled={vacancies.isFetching}
								onClick={() => void vacancies.fetchNextPage()}
							>
								Ещё вакансии
							</Button>
						)
					)}
				</div>
			</div>
			<div className='flex flex-wrap items-center gap-3'>
				<form
					className='flex max-w-full gap-2'
					role='search'
					onSubmit={e => {
						e.preventDefault()
						change(
							'search',
							String(new FormData(e.currentTarget).get('q')).trim(),
						)
					}}
				>
					<input
						key={search ?? ''}
						className={field + ' w-72'}
						name='q'
						maxLength={100}
						defaultValue={search}
						placeholder='Поиск по имени или навыку'
						aria-label='Имя или навык'
					/>
					<Button type='submit' variant='outline'>
						Найти
					</Button>
				</form>
				{view === 'list' && (
					<select
						className={field}
						aria-label='Статус'
						value={status ?? ''}
						onChange={e => change('status', e.target.value)}
					>
						<option value=''>Все статусы</option>
						{APPLICATION_STATUSES.map(s => (
							<option key={s} value={s}>
								{APPLICATION_STATUS_LABELS[s]}
							</option>
						))}
					</select>
				)}
				{(search || vacancyId || status) && (
					<Link
						className='text-sm text-primary'
						href={'/employer/applications?view=' + encodeURIComponent(view)}
					>
						Сбросить
					</Link>
				)}
				<div className='flex flex-wrap gap-1 lg:ml-auto'>
					{[
						['board', 'Воронка'],
						['list', 'Список'],
						['completed', 'Завершённые'],
					].map(([key, title]) => (
						<Button
							key={key}
							size='sm'
							aria-pressed={key === view}
							variant={key === view ? 'secondary' : 'ghost'}
							onClick={() => change('view', key)}
						>
							{title}
						</Button>
					))}
				</div>
			</div>
			{view === 'list' || view === 'completed' ? (
				<ApplicationLane
					employerId={employerId}
					title={view === 'list' ? 'Все отклики' : 'Завершённые'}
					filters={{
						...filters,
						...(view === 'list' ? { status } : { stage: 'completed' }),
					}}
					list
				/>
			) : (
				<>
					<select
						aria-label='Этап воронки'
						className={field + ' w-full lg:hidden'}
						value={active.title}
						onChange={e => change('column', e.target.value)}
					>
						{columns.map(c => (
							<option key={c.title}>{c.title}</option>
						))}
					</select>
					<div className='grid gap-4 lg:grid-cols-4'>
						{columns.map(c => (
							<div
								key={c.title}
								className={c === active ? 'min-w-0' : 'hidden min-w-0 lg:block'}
							>
								<ApplicationLane
									employerId={employerId}
									title={c.title}
									color={c.color}
									filters={{ ...filters, ...c.filter }}
								/>
							</div>
						))}
					</div>
				</>
			)}
		</main>
	)
}
