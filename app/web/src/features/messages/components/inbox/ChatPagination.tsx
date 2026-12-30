import { Button } from '@/components/ui/Button'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface ChatPaginationProps {
	page: number
	totalPages: number
	isFetching: boolean
	onPageChange: (page: number) => void
}
export function ChatPagination({
	page,
	totalPages,
	isFetching,
	onPageChange,
}: ChatPaginationProps) {
	return (
		<div className='flex items-center justify-between border-t px-4 py-3'>
			<span className='text-sm text-muted-foreground'>
				Страница {page} из {totalPages}
			</span>
			<div className='flex gap-2'>
				<Button
					type='button'
					variant='outline'
					size='icon-sm'
					aria-label='Предыдущая страница диалогов'
					disabled={page <= 1 || isFetching}
					onClick={() => onPageChange(page - 1)}
				>
					<ChevronLeft aria-hidden='true' />
				</Button>
				<Button
					type='button'
					variant='outline'
					size='icon-sm'
					aria-label='Следующая страница диалогов'
					disabled={page >= totalPages || isFetching}
					onClick={() => onPageChange(page + 1)}
				>
					<ChevronRight aria-hidden='true' />
				</Button>
			</div>
		</div>
	)
}
