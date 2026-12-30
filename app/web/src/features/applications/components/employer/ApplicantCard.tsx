import { queryKeys } from '@/config/query-cache.config'
import { APPLICATION_STATUS_LABELS } from '@/constants/applications.constants'
import {
	type EmployerApplication,
	type EmployerStatus,
} from '@/types/applications.interface'
import { useUpdateEmployerApplicationStatus } from '@features/applications/hooks'
import { formatApiError } from '@features/employer/helpers'
import { formatPublishedDate } from '@features/vacancies/helpers'
import { useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { toast } from 'sonner'

export function ApplicantCard({
	item,
	employerId,
	list,
}: {
	item: EmployerApplication
	employerId: string
	list: boolean
}) {
	const mutation = useUpdateEmployerApplicationStatus(employerId, item.id)
	const client = useQueryClient()
	async function move(status: EmployerStatus) {
		if (!status || mutation.isPending) return
		if (
			!window.confirm(
				'Изменить статус на «' + APPLICATION_STATUS_LABELS[status] + '»?',
			)
		)
			return
		try {
			await mutation.mutateAsync({ status })
			toast.success('Статус обновлён')
		} catch (error) {
			toast.error(formatApiError(error))
			await client.invalidateQueries({
				queryKey: queryKeys.applications.employerLists(employerId),
			})
		}
	}
	return (
		<article className='space-y-2 rounded-xl border bg-card p-4 text-sm wrap-anywhere'>
			{item.hidden ? (
				<strong>Профиль скрыт</strong>
			) : (
				<Link
					className='font-bold hover:text-primary'
					href={'/employer/applications/' + item.id}
				>
					{item.candidate.firstName} {item.candidate.lastName}
				</Link>
			)}
			{list && item.candidate.email && <p>{item.candidate.email}</p>}
			<p className='text-muted-foreground'>{item.vacancy.title}</p>
			<div className='flex flex-wrap items-center justify-between gap-2 text-xs'>
				<span className='rounded-md bg-secondary px-2 py-1 text-secondary-foreground'>
					{APPLICATION_STATUS_LABELS[item.status]}
				</span>
				<time dateTime={item.appliedAt}>
					{formatPublishedDate(item.appliedAt)}
				</time>
			</div>
			{!item.hidden && (
				<div className='flex items-center gap-2 border-t pt-2'>
					{item.allowedStatuses.length > 0 && (
						<select
							aria-label={
								'Изменить статус — ' +
								item.candidate.firstName +
								' ' +
								item.candidate.lastName
							}
							disabled={mutation.isPending}
							className='h-8 min-w-0 rounded-md border bg-background px-1 text-xs'
							value=''
							onChange={e => void move(e.target.value as EmployerStatus)}
						>
							<option value=''>Изменить этап</option>
							{item.allowedStatuses.map(s => (
								<option key={s} value={s}>
									{APPLICATION_STATUS_LABELS[s]}
								</option>
							))}
						</select>
					)}
					{item.conversationId && (
						<Link
							className='ml-auto text-primary'
							href={'/employer/messages/' + item.conversationId}
						>
							Чат
						</Link>
					)}
				</div>
			)}
		</article>
	)
}
