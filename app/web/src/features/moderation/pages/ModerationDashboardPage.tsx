'use client'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useSection } from '@/hooks/useSection'
import { type Board } from '@/types/moderation.interface'
import { ArrowRight, CalendarDays } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import {
	AuditFeed,
	QueryFeedback,
} from '@features/moderation/components/shared'
import { shortDate, elapsed, historyUrl } from '@features/moderation/helpers'
import {
	DashboardMetrics,
	DashboardCharts,
} from '@features/moderation/components/dashboard'

export function ModerationDashboardPage() {
	const search = useSearchParams()
	const params = new URLSearchParams()
	for (const key of ['from', 'to']) {
		const value = search.get(key)
		if (value) params.set(key, value)
	}
	const query = useSection<Board>('dashboard', params)
	const d = query.data
	const preset = (n: number) =>
		d
			? new Date(Date.parse(d.today) - (n - 1) * 86400000)
					.toISOString()
					.slice(0, 10)
			: ''
	const queue = '/moderator/inbox?scope=queue'
	return (
		<>
			<QueryFeedback query={query} />
			{query.isError && <Link href='/moderator'>Сбросить период</Link>}
			{d && (
				<>
					<DashboardMetrics data={d} />
					<div className='mt-2 flex justify-end'>
						<Button
							variant='ghost'
							size='sm'
							nativeButton={false}
							render={<Link href='/moderator/inbox' />}
						>
							Перейти к модерации вакансий
							<ArrowRight aria-hidden='true' className='size-4' />
						</Button>
					</div>
					<section className='mt-3 flex flex-wrap items-end gap-3'>
						<div className='mr-auto flex flex-wrap items-center gap-2'>
							<h2 className='text-xl font-semibold tracking-tight'>
								Аналитика
							</h2>
							<CalendarDays className='size-4 text-muted-foreground' />
							<span className='text-sm text-muted-foreground'>
								{shortDate(d.period.from)} — {shortDate(d.period.to)}
							</span>
						</div>
						<div className='flex flex-wrap items-end gap-2'>
							{([1, 7, 30] as const).map(days => (
								<Button
									key={days}
									variant={
										d.period.to === d.today && d.period.from === preset(days)
											? 'default'
											: 'outline'
									}
									size='sm'
									nativeButton={false}
									render={
										<Link
											href={
												days === 7
													? '/moderator'
													: '/moderator?from=' + preset(days) + '&to=' + d.today
											}
										/>
									}
									aria-current={
										d.period.to === d.today && d.period.from === preset(days)
											? 'page'
											: undefined
									}
								>
									{days === 1 ? 'Сегодня' : days === 7 ? 'Неделя' : 'Месяц'}
								</Button>
							))}
							<form
								key={params.toString()}
								action='/moderator'
								className='flex flex-wrap items-end gap-2'
								onSubmit={e => {
									e.preventDefault()
									const form = new FormData(e.currentTarget)
									const from = String(form.get('from')),
										to = String(form.get('to'))
									const days =
										(Date.parse(to) - Date.parse(from)) / 86400000 + 1
									if (days < 1 || days > 366) {
										toast.error('Выберите период от 1 до 366 дней')
										return
									}
									window.history.pushState(
										null,
										'',
										'/moderator?' + new URLSearchParams({ from, to }),
									)
								}}
							>
								<label className='grid gap-1 text-xs text-muted-foreground'>
									С
									<Input
										className='w-32'
										type='date'
										name='from'
										required
										max={d.today}
										defaultValue={d.period.from}
									/>
								</label>
								<label className='grid gap-1 text-xs text-muted-foreground'>
									По
									<Input
										className='w-32'
										name='to'
										type='date'
										required
										max={d.today}
										defaultValue={d.period.to}
									/>
								</label>
								<span className='pb-2 text-xs text-muted-foreground'>
									До 366 дней
								</span>
								<Button type='submit' size='sm'>
									Применить
								</Button>
							</form>
						</div>
					</section>
					<div className='mt-2 grid min-w-0 grid-cols-1 gap-2.5 lg:grid-cols-2'>
						<DashboardCharts {...d} />
						<Card className='min-w-0 gap-3 p-4'>
							<CardHeader className='flex-row items-center justify-between gap-2 px-0 py-0'>
								<CardTitle>Самые старые заявки</CardTitle>
								<Button
									variant='ghost'
									size='sm'
									nativeButton={false}
									render={<Link href={queue} />}
								>
									В очередь
									<ArrowRight className='size-4' />
								</Button>
							</CardHeader>
							<CardDescription>
								Вакансии, которые дольше всех ждут решения
							</CardDescription>
							<CardContent className='px-0'>
								{!d.oldest.length && (
									<p className='py-8 text-center text-sm text-muted-foreground'>
										Все заявки проверены
									</p>
								)}
								{d.oldest.map(v => (
									<Link
										className='flex min-w-0 flex-wrap items-center gap-3 border-b py-2.5 text-sm text-foreground last:border-0 hover:bg-muted/50'
										key={v.id}
										href={queue + '&preview=' + v.id}
									>
										<span className='grid size-9 shrink-0 place-items-center rounded-lg bg-violet-100 text-xs font-semibold text-violet-700'>
											{v.company
												.trim()
												.split(/\s+/)
												.slice(0, 2)
												.map(word => word[0])
												.join('')
												.toUpperCase()}
										</span>
										<span className='min-w-0 flex-1'>
											<strong className='block truncate font-medium'>
												{v.title}
											</strong>
											<span className='text-muted-foreground'>
												{v.company} · {v.id.slice(0, 8)}
											</span>
										</span>
										<Badge
											variant='outline'
											className={
												v.group === 'FIRST'
													? 'border-blue-200 bg-blue-50 text-blue-700'
													: 'border-violet-200 bg-violet-50 text-violet-700'
											}
										>
											{v.group === 'FIRST'
												? 'На проверке'
												: 'Повторная проверка'}
										</Badge>
										<span className='shrink-0 text-xs tabular-nums text-amber-700'>
											{elapsed(v.submittedAt ?? undefined, d.now)}
										</span>
									</Link>
								))}
							</CardContent>
						</Card>
						<Card className='min-w-0 gap-3 p-4'>
							<CardHeader className='flex-row items-center justify-between gap-2 px-0 py-0'>
								<CardTitle>Последние действия</CardTitle>
								<Button
									variant='ghost'
									size='sm'
									nativeButton={false}
									render={
										<Link href={historyUrl(d.period.from, d.period.to)} />
									}
								>
									История
									<ArrowRight className='size-4' />
								</Button>
							</CardHeader>
							<CardDescription>За выбранный период</CardDescription>
							<CardContent className='px-0'>
								<AuditFeed items={d.recent} today={d.today} />
							</CardContent>
						</Card>
					</div>
				</>
			)}
		</>
	)
}
