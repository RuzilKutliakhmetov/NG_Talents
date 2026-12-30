import { Button } from '@/components/ui/Button'
import type { NotificationPage } from '@/types/notifications.interface'
import { ChevronLeft, ChevronRight } from 'lucide-react'
interface NotificationPaginationProps {
	page: number
	pagination: NotificationPage['pagination']
	isFetching: boolean
	onPageChange: (page: number) => void
}
export function NotificationPagination({
	page,
	pagination: { total, totalPages },
	isFetching,
	onPageChange,
}: NotificationPaginationProps) {
	return (
		<div className='flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3'>
			<p className='text-sm text-muted-foreground'>
				{total === 0
					? 'Нет уведомлений'
					: `Страница ${page} из ${Math.max(totalPages, 1)} · ${total} всего`}
			</p>
			<div className='flex gap-2'>
				<Button
					type='button'
					variant='outline'
					size='icon-sm'
					aria-label='Предыдущая страница'
					disabled={page <= 1 || isFetching}
					onClick={() => onPageChange(page - 1)}
				>
					<ChevronLeft aria-hidden='true' />
				</Button>
				<Button
					type='button'
					variant='outline'
					size='icon-sm'
					aria-label='Следующая страница'
					disabled={page >= totalPages || isFetching}
					onClick={() => onPageChange(page + 1)}
				>
					<ChevronRight aria-hidden='true' />
				</Button>
			</div>
		</div>
	)
}
