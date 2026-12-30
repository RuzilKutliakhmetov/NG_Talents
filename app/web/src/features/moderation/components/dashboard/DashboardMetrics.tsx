import { Card } from '@/components/ui/Card'
import { type Board } from '@/types/moderation.interface'
import {
	ArrowUpRight,
	CircleCheck,
	CircleX,
	Clock,
	Repeat2,
	Undo2,
} from 'lucide-react'
import Link from 'next/link'

export function DashboardMetrics({ data: d }: { data: Board }) {
	const allTime = (action: string) =>
		'/moderator/audit?' + new URLSearchParams({ reviewsOnly: 'true', action })
	const tone = [
		'border-orange-200 bg-orange-50 text-orange-950',
		'border-violet-200 bg-violet-50 text-violet-950',
		'border-amber-200 bg-amber-50 text-amber-950',
		'border-emerald-200 bg-emerald-50 text-emerald-950',
		'border-rose-200 bg-rose-50 text-rose-950',
	]
	const cards = [
		[
			Clock,
			1,
			d.first,
			'На первой проверке',
			'Ждут рассмотрения',
			'/moderator/inbox?group=FIRST',
			tone[0],
		],
		[
			Repeat2,
			2,
			d.repeat,
			'Повторная проверка',
			'После доработки',
			'/moderator/inbox?group=REPEAT',
			tone[1],
		],
		[
			CircleCheck,
			4,
			d.metrics.published,
			'Опубликовано',
			'За всё время',
			allTime('APPROVE'),
			tone[3],
		],
		[
			Undo2,
			3,
			d.metrics.returned,
			'Возвращено',
			'За всё время',
			allTime('RETURN_FOR_REVISION'),
			tone[2],
		],
		[
			CircleX,
			5,
			d.metrics.rejected,
			'Отклонено',
			'За всё время',
			allTime('REJECT'),
			tone[4],
		],
	] as const
	return (
		<div className='grid grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] gap-2.5'>
			{cards.map(([Icon, , value, name, subtitle, url, cardTone]) => (
				<Link
					href={url}
					key={name}
					className='group min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
				>
					<Card
						className={
							'h-full gap-3 border p-3 shadow-none transition-shadow group-hover:shadow-md ' +
							cardTone
						}
					>
						<div className='flex items-center gap-2 text-sm font-medium'>
							<Icon aria-hidden='true' className='size-4 shrink-0' />
							<strong className='truncate'>{name}</strong>
							<ArrowUpRight
								aria-hidden='true'
								className='ml-auto size-4 shrink-0 opacity-60'
							/>
						</div>
						<div className='flex flex-wrap items-end justify-between gap-2'>
							<b className='text-2xl leading-none tabular-nums'>
								{value.toLocaleString('ru-RU')}
							</b>
							<span className='text-xs text-muted-foreground'>{subtitle}</span>
						</div>
					</Card>
				</Link>
			))}
		</div>
	)
}
