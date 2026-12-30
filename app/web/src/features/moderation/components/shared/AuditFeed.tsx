import { Badge } from '@/components/ui/Badge'
import { actions } from '@/constants/moderation.constants'
import { type AuditEvent } from '@/types/moderation.interface'
import { businessDay, date, shortDate } from '@features/moderation/helpers'
import { Archive, CheckCircle2, History, Undo2, XCircle } from 'lucide-react'
import Link from 'next/link'

const eventIcons: Partial<Record<AuditEvent['action'], typeof History>> = {
	APPROVE: CheckCircle2,
	RETURN_FOR_REVISION: Undo2,
	REJECT: XCircle,
	UNPUBLISH: Archive,
}

export function AuditFeed({
	items,
	today,
	comments = false,
}: {
	items: AuditEvent[]
	today: string
	comments?: boolean
}) {
	if (!items.length)
		return (
			<p className='py-8 text-center text-sm text-muted-foreground'>
				За этот период действий нет
			</p>
		)
	return (
		<>
			{items.map(e => {
				const Icon = eventIcons[e.action] ?? History
				const tone =
					e.action === 'APPROVE'
						? 'border-emerald-200 bg-emerald-50 text-emerald-700'
						: e.action === 'REJECT'
							? 'border-rose-200 bg-rose-50 text-rose-700'
							: e.action === 'RETURN_FOR_REVISION'
								? 'border-amber-200 bg-amber-50 text-amber-700'
								: 'border-border bg-muted text-muted-foreground'
				const same = businessDay(Date.parse(e.createdAt)) === today
				const author =
					[e.actor.firstName, e.actor.lastName].filter(Boolean).join(' ') ||
					'Пользователь без имени'
				return (
					<Link
						key={e.id}
						className='group flex w-full flex-wrap items-start gap-3 border-b py-3 text-sm text-foreground last:border-0 hover:bg-muted/50 focus-visible:outline-none'
						href={
							'/moderator/inbox?preview=' +
							encodeURIComponent(e.vacancyId) +
							(e.roundId ? '&roundId=' + encodeURIComponent(e.roundId) : '')
						}
					>
						<span className='grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground'>
							<Icon />
						</span>
						<div className='min-w-0 flex-1'>
							<strong className='block truncate font-medium text-foreground'>
								{e.vacancy.title}
							</strong>
							<span className='text-muted-foreground'>{author}</span>
							{comments && e.comment && (
								<span className='mt-1 block whitespace-pre-wrap text-xs text-muted-foreground'>
									{e.comment}
								</span>
							)}
						</div>
						<Badge variant='outline' className={tone}>
							{actions[e.action]}
						</Badge>
						<time
							className='ml-auto shrink-0 text-xs text-muted-foreground'
							dateTime={e.createdAt}
							title={date(e.createdAt)}
						>
							{same
								? new Date(e.createdAt).toLocaleTimeString('ru-RU', {
										timeZone: 'Asia/Yekaterinburg',
										hour: '2-digit',
										minute: '2-digit',
									})
								: shortDate(e.createdAt)}
						</time>
					</Link>
				)
			})}
		</>
	)
}
