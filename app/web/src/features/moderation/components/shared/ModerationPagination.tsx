import { Button } from '@/components/ui/Button'
import { type Paged } from '@/types/moderation.interface'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

export function ModerationPagination({
	root,
	meta,
}: {
	root: string
	meta: Paged<unknown>['meta']
}) {
	const search = useSearchParams()
	function link(page: number) {
		const p = new URLSearchParams(search)
		p.set('page', String(page))
		return root + '?' + p
	}
	if (meta.totalPages <= 1 && meta.page === 1) return null
	return (
		<div className='flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm'>
			<span className='text-muted-foreground'>Всего {meta.total}</span>
			<div className='flex items-center gap-2'>
				{meta.page > 1 && (
					<Button
						variant='outline'
						size='icon'
						render={
							<Link
								href={link(
									Math.max(1, Math.min(meta.page - 1, meta.totalPages)),
								)}
								aria-label='Назад'
							/>
						}
					>
						<ChevronLeft />
					</Button>
				)}
				<span className='tabular-nums'>
					{meta.page} / {Math.max(1, meta.totalPages)}
				</span>
				{meta.page < meta.totalPages && (
					<Button
						variant='outline'
						size='icon'
						render={<Link href={link(meta.page + 1)} aria-label='Далее' />}
					>
						<ChevronRight />
					</Button>
				)}
			</div>
		</div>
	)
}
