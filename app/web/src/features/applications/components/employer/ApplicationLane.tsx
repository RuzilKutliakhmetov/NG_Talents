import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { type Filters } from '@/types/applications.interface'
import { useApplicationLane } from '@features/applications/hooks'
import { formatApiError } from '@features/employer/helpers'
import { ApplicantCard } from './ApplicantCard'

export function ApplicationLane({
	employerId,
	title,
	filters,
	color = 'bg-primary',
	list = false,
}: {
	employerId: string
	title: string
	filters: Filters
	color?: string
	list?: boolean
}) {
	const query = useApplicationLane(employerId, filters, list)
	const total = query.data?.pages[0].pagination.total
	return (
		<section className='min-h-64 space-y-3 rounded-2xl border bg-muted p-3 lg:min-h-[60vh]'>
			<h2 className='flex items-center gap-2 font-semibold'>
				<span className={'size-2 rounded-full ' + color} />
				{title}
				<span className='ml-auto text-sm text-primary'>{total}</span>
			</h2>
			{query.isPending && <Skeleton className='h-32 bg-card' />}
			{query.data?.pages
				.flatMap(p => p.items)
				.map(item => (
					<ApplicantCard
						key={item.id}
						item={item}
						employerId={employerId}
						list={list}
					/>
				))}
			{total === 0 && (
				<p className='py-6 text-center text-sm text-muted-foreground'>
					Нет откликов
				</p>
			)}
			{query.isError ? (
				<div role='alert' className='text-sm'>
					{formatApiError(query.error)}{' '}
					<Button
						variant='outline'
						onClick={() =>
							void (query.isFetchNextPageError
								? query.fetchNextPage()
								: query.refetch())
						}
					>
						Повторить
					</Button>
				</div>
			) : (
				query.hasNextPage && (
					<Button
						className='w-full'
						variant='outline'
						disabled={query.isFetching}
						onClick={() => void query.fetchNextPage()}
					>
						Показать ещё
					</Button>
				)
			)}
		</section>
	)
}
