import { moderationService } from '@/api/services/moderation.service'
import { Button } from '@/components/ui/Button'
import { queryKeys } from '@/config/query-cache.config'
import { type Position } from '@/types/moderation-history.interface'
import { type ReviewVacancy } from '@/types/moderation.interface'
import { useQueueListState } from '@features/moderation/hooks'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { type ReactNode } from 'react'

export function QueuePositionBar({
	v,
	children,
}: {
	v: ReviewVacancy
	children: ReactNode
}) {
	const { href, params } = useQueueListState(),
		router = useRouter()
	const pos = useQuery({
		queryKey: queryKeys.moderation.neighbors(v.id, params.toString(), v.status),
		queryFn: async () => moderationService.getNeighbors<Position>(v.id, params),
		retry: false,
		refetchInterval: 30000,
	})
	const date = v.round?.submittedAt ?? v.createdAt
	const mins = Math.max(
		0,
		Math.floor((pos.dataUpdatedAt - Date.parse(date)) / 60000),
	)
	return (
		<div className='mb-4 flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 text-xs'>
			{children}
			<span>
				{v.round ? 'Поступила' : 'Создана'}{' '}
				{new Date(date).toLocaleString('ru-RU')}
			</span>
			{pos.dataUpdatedAt > 0 &&
				['PENDING_MODERATION', 'MODERATION'].includes(v.status) && (
					<span>
						Ожидание {Math.floor(mins / 60)} ч {mins % 60} мин
					</span>
				)}
			<div className='ml-auto flex items-center gap-2'>
				{pos.isError ? (
					<Button size='sm' variant='outline' onClick={() => pos.refetch()}>
						Обновить позицию
					</Button>
				) : (
					pos.data && (
						<>
							{(['previousId', 'nextId'] as const).map(k => {
								const id = pos.data[k]
								const index = pos.data.position + (k === 'previousId' ? -1 : 1)
								return (
									<Button
										data-leave-review
										key={k}
										size='sm'
										variant='outline'
										disabled={!id}
										onClick={() =>
											id &&
											router.push(
												href(
													{
														page: String(
															Math.ceil(
																index / Number(params.get('limit') || 20),
															),
														),
													},
													id,
												),
											)
										}
									>
										{k === 'previousId' ? 'Предыдущая' : 'Следующая'}
									</Button>
								)
							})}
							<span>
								{pos.data.position} из {pos.data.total}
							</span>
						</>
					)
				)}
			</div>
		</div>
	)
}
