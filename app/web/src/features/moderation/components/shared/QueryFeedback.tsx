import { normalizeApiError } from '@/api/api-error'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { type UseQueryResult } from '@tanstack/react-query'

export function QueryFeedback({ query }: { query: UseQueryResult<unknown> }) {
	if (query.isPending)
		return (
			<Card role='status' className='p-4 text-sm text-muted-foreground'>
				Загрузка…
			</Card>
		)
	if (query.isError)
		return (
			<Card
				role='alert'
				className='flex-row flex-wrap items-center justify-between gap-3 p-4 text-sm'
			>
				<p>
					{normalizeApiError(query.error).message}{' '}
					{query.data != null && 'Показаны данные последней успешной загрузки.'}
				</p>
				<Button variant='outline' size='sm' onClick={() => query.refetch()}>
					Повторить
				</Button>
			</Card>
		)
	return null
}
