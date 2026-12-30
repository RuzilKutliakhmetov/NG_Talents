import { moderationService } from '@/api/services/moderation.service'
import { Button } from '@/components/ui/Button'
import { queryKeys } from '@/config/query-cache.config'
import { fieldNames } from '@features/moderation/helpers'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'

export function SelectedRound({ id }: { id: string }) {
	const roundId = useSearchParams().get('roundId')
	const query = useQuery({
		queryKey: queryKeys.moderation.round(id, roundId),
		enabled: !!roundId,
		retry: false,
		queryFn: async () =>
			moderationService.getVersions<{
				target: {
					number: number
					snapshot: Record<string, unknown> | null
					employerReply: string | null
				} | null
			}>(id, { roundId }),
	})
	if (!roundId) return null
	return (
		<section className='mb-5 space-y-3 rounded-xl border bg-white p-5'>
			<h2 className='font-semibold'>Раунд из журнала</h2>
			<p>
				Исторический снимок доступен только для просмотра. Панель решений ниже
				относится к текущему раунду.
			</p>
			{query.isPending ? (
				'Загрузка…'
			) : query.isError ? (
				<Button onClick={() => query.refetch()}>
					Повторить загрузку раунда
				</Button>
			) : query.data?.target ? (
				<>
					<b>Раунд {query.data.target.number}</b>
					<p>{query.data.target.employerReply}</p>
					{query.data.target.snapshot ? (
						<details>
							<summary>Показать содержимое снимка</summary>
							{Object.entries(query.data.target.snapshot).map(([k, v]) => (
								<div key={k} className='my-3 whitespace-pre-wrap wrap-anywhere'>
									<b>{fieldNames[k] || k}</b>
									<p>
										{typeof v === 'object'
											? JSON.stringify(v, null, 2)
											: String(v ?? '—')}
									</p>
								</div>
							))}
						</details>
					) : (
						<p>Снимок не сохранён.</p>
					)}
				</>
			) : (
				<p>Раунд не найден</p>
			)}
		</section>
	)
}
