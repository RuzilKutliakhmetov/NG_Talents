import { moderationService } from '@/api/services/moderation.service'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { queryKeys } from '@/config/query-cache.config'
import { authStore } from '@features/auth/store'
import { type Pair } from '@/types/moderation-history.interface'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { FieldDifference } from './FieldDifference'
import { RevisionCaption } from './RevisionCaption'

export function RevisionComparison({
	latest,
	id,
}: {
	latest: Pair
	id: string
}) {
	const actor = authStore(s => s.user?.id)
	const [only, filter] = useState(true)
	const [pair, setPair] = useState<{ base: number; target: number } | null>(
		null,
	)
	const query = useQuery({
		queryKey: queryKeys.moderation.versions(actor, id, pair),
		enabled: !!pair,
		retry: false,
		queryFn: async () => moderationService.getVersions<Pair>(id, pair),
	})
	const result = pair ? query.data : latest
	const a = result?.base,
		b = result?.target,
		changed = result?.changedFields
	const max = latest.target?.number ?? 1
	return (
		<Card className='min-w-0 gap-4 p-4 text-sm wrap-anywhere'>
			{max > 2 && (
				<form
					className='flex flex-wrap items-end gap-2'
					onSubmit={e => {
						e.preventDefault()
						const form = new FormData(e.currentTarget)
						setPair({
							base: Number(form.get('base')),
							target: Number(form.get('target')),
						})
					}}
				>
					{(['base', 'target'] as const).map(key => (
						<label key={key}>
							{key === 'base' ? 'Было' : 'Стало'}
							<input
								name={key}
								type='number'
								className='ml-1 w-20 rounded-lg border p-2'
								min={key === 'base' ? 1 : 2}
								max={key === 'base' ? max - 1 : max}
								required
								defaultValue={
									key === 'base' ? (latest.base?.number ?? max - 1) : max
								}
							/>
						</label>
					))}
					<Button size='sm' type='submit'>
						Сравнить раунды
					</Button>
				</form>
			)}
			{pair && query.isPending ? (
				'Загрузка…'
			) : pair && query.isError ? (
				<p role='alert'>
					Проверьте номера и порядок раундов.{' '}
					<Button variant='outline' onClick={() => query.refetch()}>
						Повторить
					</Button>
				</p>
			) : (
				<>
					<div className='grid gap-2 md:grid-cols-2'>
						{a && <RevisionCaption round={a} />}
						{b && <RevisionCaption round={b} />}
					</div>
					{!a || !b || !a.snapshot || !b.snapshot || !changed ? (
						<p>
							{max === 1
								? 'Это первая подача. Предыдущей версии нет.'
								: 'Для одного из раундов снимок не сохранён. Сравнение недоступно.'}
						</p>
					) : (
						<>
							{b.number !== max && (
								<p className='bg-amber-50 p-2'>
									Просмотр истории. Решения справа относятся к текущему раунду{' '}
									{max}.
								</p>
							)}
							<label>
								<input
									type='checkbox'
									checked={only}
									onChange={e => filter(e.target.checked)}
								/>{' '}
								Только изменённые поля ({changed.length})
							</label>
							{only && !changed.length && (
								<p>Содержимое вакансии не изменилось.</p>
							)}
							{(only
								? changed
								: Array.from(
										new Set([
											...Object.keys(a.snapshot),
											...Object.keys(b.snapshot),
										]),
									)
							).map(key => (
								<FieldDifference
									key={key}
									field={key}
									a={a.snapshot?.[key]}
									b={b.snapshot?.[key]}
								/>
							))}
						</>
					)}
				</>
			)}
		</Card>
	)
}
