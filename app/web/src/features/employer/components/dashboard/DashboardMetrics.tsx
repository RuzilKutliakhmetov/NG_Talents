import { type Overview } from '@/types/employer.interface'
import { BriefcaseBusiness, CalendarDays, Clock3, Users } from 'lucide-react'

function diff(value: number | null, previous: number | null) {
	if (value === null || previous === null) return 'Недостаточно данных'
	if (!previous) return value ? 'В прошлом периоде — 0' : 'Без изменений'
	const n = Math.round(((value - previous) * 100) / previous)
	return n ? (n > 0 ? '+' : '') + n + '% к прошлому периоду' : 'Без изменений'
}

export function DashboardMetrics({
	data,
	timeZone,
}: {
	data: Overview
	timeZone: string
}) {
	return (
		<>
			<div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
				{(
					[
						[
							BriefcaseBusiness,
							'Активные вакансии',
							data.active,
							'Сейчас · черновиков ' + data.drafts,
						],
						[
							Users,
							'Отклики за период',
							data.current.count,
							diff(data.current.count, data.previous.count),
						],
						[
							CalendarDays,
							'Переходы на интервью',
							data.current.interviews,
							diff(data.current.interviews, data.previous.interviews),
						],
						[
							Clock3,
							'До первой реакции',
							data.current.hours === null
								? '—'
								: data.current.hours < 1
									? Math.round(data.current.hours * 60) + ' мин'
									: data.current.hours.toLocaleString('ru-RU', {
											maximumFractionDigits: 1,
										}) + ' ч',
							diff(data.current.hours, data.previous.hours),
						],
					] as const
				).map(([Icon, title, value, note]) => (
					<section
						key={title}
						className={`min-w-0 rounded-2xl border bg-card p-5 bg-linear-to-br from-secondary to-card to-70%`}
					>
						<h2 className='flex items-center gap-2 text-sm font-medium'>
							<Icon
								aria-hidden
								className='size-9 rounded-lg bg-primary p-2 text-primary-foreground'
							/>
							{title}
						</h2>
						<strong className='my-2 block text-3xl'>{value}</strong>
						<p className='text-xs text-muted-foreground'>{note}</p>
					</section>
				))}
			</div>
			<p className='text-xs text-muted-foreground'>
				Первая реакция — среднее время до просмотра или другой смены статуса
				работодателем по откликам периода. Отклики без реакции исключены.
				Часовой пояс — {timeZone}.
			</p>
		</>
	)
}
