import { APPLICATION_STATUS_LABELS } from '@/constants/applications.constants'
import { type ApplicationHistoryEntry } from '@/types/applications.interface'
import { formatApplicationDate } from '@features/applications/helpers'

export function ApplicationHistory({
	entries,
}: {
	entries: ApplicationHistoryEntry[]
}) {
	return (
		<ol className='mt-4 space-y-3'>
			{entries.map(entry => (
				<li key={entry.id} className='rounded-md border p-3'>
					<p className='font-medium'>
						{entry.fromStatus
							? `${APPLICATION_STATUS_LABELS[entry.fromStatus]} → `
							: ''}
						{APPLICATION_STATUS_LABELS[entry.toStatus]}
					</p>
					<p className='mt-1 text-sm text-muted-foreground'>
						{entry.actor
							? `${entry.actor.firstName} ${entry.actor.lastName} · ${entry.actor.role}`
							: entry.actorRole}{' '}
						· {formatApplicationDate(entry.createdAt)}
					</p>
					{entry.comment ? (
						<p className='mt-2 whitespace-pre-wrap text-sm'>{entry.comment}</p>
					) : null}
				</li>
			))}
		</ol>
	)
}
