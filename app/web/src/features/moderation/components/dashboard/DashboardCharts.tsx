import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/Card'
import { type Board } from '@/types/moderation.interface'
import { historyUrl, shortDate } from '@features/moderation/helpers'
import Link from 'next/link'

const segments = [
	['published', 'Опубликовано', 'APPROVE', '#1aa34e', 'text-emerald-600'],
	[
		'returned',
		'На доработку',
		'RETURN_FOR_REVISION',
		'#ee571f',
		'text-amber-600',
	],
	['rejected', 'Отклонено', 'REJECT', '#dc2626', 'text-rose-600'],
] as const

export function DashboardCharts({ daily, period: { from, to } }: Board) {
	const totals = { published: 0, returned: 0, rejected: 0 }
	const bars = daily.map(d => {
		for (const [key] of segments) totals[key] += d[key]
		return { day: d.day, count: d.published + d.returned + d.rejected }
	})
	const sum = totals.published + totals.returned + totals.rejected
	const first = (100 * totals.published) / (sum || 1),
		second = (100 * (sum - totals.rejected)) / (sum || 1)
	const ring = sum
		? 'conic-gradient(#1aa34e ' +
			first +
			'%,#ee571f 0 ' +
			second +
			'%,#dc2626 0)'
		: '#e5e9ef'
	const max = Math.max(
		4,
		Math.ceil(Math.max(...bars.map(b => b.count)) / 4) * 4,
	)
	return (
		<>
			<Card className='min-w-0 gap-3 p-4'>
				<CardHeader className='gap-1 px-0 py-0'>
					<CardTitle>Динамика модерации</CardTitle>
					<CardDescription>Решения за выбранный период</CardDescription>
				</CardHeader>
				<CardContent className='grid grid-cols-[2rem_minmax(0,1fr)] gap-2 px-0'>
					<div
						aria-hidden='true'
						className='flex h-32 flex-col justify-between pb-5 text-xs text-muted-foreground'
					>
						{[4, 3, 2, 1, 0].map(n => (
							<span key={n}>{(max * n) / 4}</span>
						))}
					</div>
					<div className='overflow-x-auto pb-5'>
						<div
							className='flex h-32 border-b bg-[repeating-linear-gradient(to_bottom,#e9edf3_0_1px,transparent_1px_25%)]'
							style={{ minWidth: bars.length * 24 }}
						>
							{bars.map(({ day, count }, i) => (
								<div
									key={day}
									className='group relative flex min-w-6 flex-1 items-end justify-center'
								>
									<Link
										className='flex h-full w-full items-end justify-center'
										href={historyUrl(day, day)}
										aria-label={day + ' · решений ' + count}
										title={shortDate(day) + ' · решений ' + count}
									>
										<span
											className='w-1/2 max-w-10 rounded-t bg-primary'
											style={{ height: (count * 100) / max + '%' }}
										/>
										<span className='pointer-events-none absolute top-0 hidden rounded bg-foreground px-1.5 py-0.5 text-xs text-background group-hover:block group-focus-within:block'>
											{count}
										</span>
									</Link>
									{i % Math.min(4, Math.ceil(bars.length / 7)) === 0 && (
										<span className='absolute top-full whitespace-nowrap text-[10px] text-muted-foreground'>
											{shortDate(day)}
										</span>
									)}
								</div>
							))}
						</div>
					</div>
				</CardContent>
			</Card>
			<Card className='min-w-0 gap-3 p-4'>
				<CardHeader className='gap-1 px-0 py-0'>
					<CardTitle>Решения модераторов</CardTitle>
					<CardDescription>За выбранный период</CardDescription>
				</CardHeader>
				<CardContent className='flex flex-wrap items-center gap-4 px-0'>
					<div
						className='grid size-24 shrink-0 place-items-center rounded-full p-3'
						style={{ background: ring }}
					>
						<div className='grid size-full place-content-center rounded-full bg-background text-center'>
							<b className='text-xl tabular-nums text-foreground'>{sum}</b>
							<span className='text-xs text-muted-foreground'>Всего</span>
						</div>
					</div>
					<div className='min-w-40 flex-1'>
						{segments.map(([key, label, action, , colorClass]) => (
							<Link
								className='flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted'
								key={key}
								href={historyUrl(from, to, action)}
							>
								<span className={'text-base ' + colorClass} aria-hidden='true'>
									●
								</span>
								{label}
								<strong className='ml-auto tabular-nums text-foreground'>
									{totals[key]}
								</strong>
							</Link>
						))}
					</div>
				</CardContent>
			</Card>
		</>
	)
}
