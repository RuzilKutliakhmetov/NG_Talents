import { type Round } from '@/types/moderation-history.interface'

export function RevisionCaption({ round }: { round: Round }) {
	const user = round.submittedBy
	return (
		<div className='space-y-1 rounded-xl bg-muted p-3 text-sm'>
			<b>Раунд {round.number}</b>
			<p>
				{round.submittedAt
					? new Date(round.submittedAt).toLocaleString('ru-RU')
					: 'Дата неизвестна'}{' '}
				·{' '}
				{user
					? [user.firstName, user.lastName].filter(Boolean).join(' ') || user.id
					: 'Автор неизвестен'}
			</p>
			{round.employerReply && (
				<p className='whitespace-pre-wrap'>
					Ответ работодателя — {round.employerReply}
				</p>
			)}
			{round.issues.map(x => (
				<p className='border-t pt-2' key={x.id}>
					{!x.visibleToEmployer
						? 'Внутреннее'
						: x.resolved == null
							? 'Не проверено'
							: x.resolved
								? 'Исправлено'
								: 'Не исправлено'}{' '}
					· «{x.quote}» — {x.comment}
				</p>
			))}
		</div>
	)
}
