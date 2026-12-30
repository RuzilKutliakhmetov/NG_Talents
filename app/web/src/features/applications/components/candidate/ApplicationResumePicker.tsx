import { Button } from '@/components/ui/Button'
import { selectApplicationResume } from '@features/applications/helpers'
import { formatPublishedDate } from '@features/vacancies/helpers'
import { FileText } from 'lucide-react'
import Link from 'next/link'

export function ApplicationResumePicker({
	selection,
	setResumeId,
}: {
	selection: ReturnType<typeof selectApplicationResume>
	setResumeId: (id: string | null) => void
}) {
	const { published, selected, unavailable, hasResumes } = selection
	return (
		<>
			<label htmlFor='resume' className='text-xl font-bold'>
				1. Резюме
			</label>
			<div className='flex items-center gap-3 rounded-xl border border-primary/30 bg-secondary p-4 text-secondary-foreground'>
				<FileText aria-hidden className='size-5 shrink-0' />
				<div className='min-w-0 flex-1'>
					<select
						id='resume'
						className='w-full truncate bg-secondary font-semibold'
						value={selected?.id ?? ''}
						onChange={e => setResumeId(e.target.value)}
					>
						{published.map(r => (
							<option key={r.id} value={r.id}>
								{r.desiredPosition || r.title}
								{r.isPrimary ? ' · основное' : ''}
							</option>
						))}
						<option value=''>Не прикреплять резюме</option>
					</select>
					{selected && (
						<p className='mt-1 text-xs'>
							Обновлено {formatPublishedDate(selected.updatedAt)} · Готово к
							отправке
						</p>
					)}
				</div>
			</div>
			{unavailable && (
				<p role='alert'>
					Выбранное резюме больше недоступно.{' '}
					<Button
						type='button'
						variant='link'
						onClick={() => setResumeId(null)}
					>
						Обновить выбор
					</Button>
				</p>
			)}
			{!published.length && (
				<p>
					Нет опубликованных резюме. Можно отправить отклик без резюме или
					опубликовать его в новой вкладке.
				</p>
			)}
			<Link
				href={hasResumes ? '/candidate/resumes' : '/candidate/resumes/new'}
				target='_blank'
				rel='noopener'
				className='w-fit text-sm font-medium text-blue-700 hover:underline dark:text-blue-300'
			>
				{hasResumes ? 'Управление резюме' : 'Создать резюме'} ↗
			</Link>
		</>
	)
}
