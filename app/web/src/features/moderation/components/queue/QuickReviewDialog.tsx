import { useModerationVacancy } from '@features/moderation/hooks'
import { ChevronLeft, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { QuickReview } from './QuickReview'

export function QuickReviewDialog({
	id,
	close,
}: {
	id: string
	close: () => void
}) {
	const ref = useRef<HTMLDialogElement>(null)
	const query = useModerationVacancy(id)
	const [dirty, protect] = useState(false),
		[busy, lock] = useState(false)
	useEffect(() => {
		const dialog = ref.current!
		dialog.showModal()
		return () => dialog.close()
	}, [])
	function cancel() {
		if (
			!busy &&
			(!dirty || window.confirm('Закрыть без сохранения комментария?'))
		)
			close()
	}
	return (
		<dialog
			ref={ref}
			className='fixed inset-0 m-auto max-h-[94dvh] w-[min(660px,96vw)] overflow-y-auto rounded-2xl bg-white p-6 text-slate-600 shadow-[0_20px_50px_#12234033] backdrop:bg-slate-900/40 max-sm:p-3 [&>*+*]:mt-4'
			aria-label='Заявка на вакансию'
			onCancel={e => {
				e.preventDefault()
				cancel()
			}}
		>
			<div className='flex items-center justify-between gap-2'>
				<button
					className='rounded px-2 py-1 font-semibold text-sky-700 hover:bg-sky-50 disabled:cursor-default disabled:opacity-45'
					disabled={busy}
					onClick={cancel}
				>
					<ChevronLeft />К очереди
				</button>
				<button
					className='rounded p-2 font-semibold text-sky-700 hover:bg-sky-50 disabled:cursor-default disabled:opacity-45'
					disabled={busy}
					aria-label='Закрыть'
					onClick={cancel}
				>
					<X />
				</button>
			</div>
			{query.isPending && (
				<p className='text-muted-foreground' role='status'>
					Загрузка заявки…
				</p>
			)}
			{query.isError && (
				<p className='text-red-700' role='alert'>
					Не удалось обновить заявку.{' '}
					<button
						className='rounded px-1 py-0.5 font-semibold text-sky-700 underline hover:bg-sky-50'
						onClick={() => query.refetch()}
					>
						Повторить
					</button>
				</p>
			)}
			{query.data && (
				<QuickReview
					v={query.data}
					stale={query.isError}
					close={close}
					protect={protect}
					lock={lock}
				/>
			)}
		</dialog>
	)
}
