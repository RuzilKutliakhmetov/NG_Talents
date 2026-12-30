import { Badge } from '@/components/ui/Badge'
import { Button, buttonVariants } from '@/components/ui/Button'
import { type StructuredResume } from '@/types/candidate.interface'
import { useResumeActions } from '@features/candidate/hooks'
import { cn } from 'cn'
import { Copy, Download, Trash2 } from 'lucide-react'
import Link from 'next/link'

const statusLabels = {
	DRAFT: 'Черновик',
	PUBLISHED: 'Опубликовано',
	ARCHIVED: 'Архив',
}

const updatedDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' })
interface ResumeListItemProps {
	resume: StructuredResume
	actions: ReturnType<typeof useResumeActions>
}

export function ResumeListItem({ resume, actions }: ResumeListItemProps) {
	const {
		publish,
		unpublish,
		primary,
		archive,
		copy,
		remove,
		pdfId,
		exportPdf,
		runAction,
	} = actions
	return (
		<li className='px-4 py-5 sm:px-6'>
			<div className='flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'>
				<div className='min-w-0'>
					<div className='flex flex-wrap items-center gap-2'>
						<h2 className='truncate font-semibold'>
							{resume.desiredPosition || 'Профессия не указана'}
						</h2>
						<Badge variant='outline'>{statusLabels[resume.status]}</Badge>
						{resume.isPrimary ? <Badge>Основное</Badge> : null}
					</div>
					<p className='mt-1 text-sm text-muted-foreground'>
						{resume.specialization || 'Специализация не указана'}
						{resume.city ? ` · ${resume.city}` : ''}
					</p>
					<p className='mt-1 text-xs text-muted-foreground'>
						Обновлено: {updatedDate.format(new Date(resume.updatedAt))}
					</p>
					{resume.completion ? (
						<p className='mt-2 text-xs text-muted-foreground'>
							Заполненность: {resume.completion.percent}% ·{' '}
							{resume.completion.canPublish
								? 'готово к публикации'
								: 'требуется заполнение'}
						</p>
					) : null}
				</div>
				<div className='flex flex-wrap gap-2'>
					{!resume.isPrimary && resume.status === 'PUBLISHED' && (
						<Button
							variant='outline'
							size='sm'
							disabled={primary.isPending}
							onClick={() =>
								void runAction(
									primary.mutateAsync,
									resume.id,
									'Основное резюме изменено.',
								)
							}
						>
							Сделать основным
						</Button>
					)}
					<Button
						type='button'
						variant='outline'
						size='sm'
						disabled={pdfId === resume.id}
						onClick={() =>
							void exportPdf(resume.id, resume.desiredPosition || resume.title)
						}
					>
						<Download aria-hidden='true' />
						{pdfId === resume.id ? 'Формирование…' : 'PDF'}
					</Button>
					<Link
						href={`/candidate/resumes/${resume.id}`}
						className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
					>
						Открыть
					</Link>
					<Button
						type='button'
						variant='outline'
						size='sm'
						disabled={copy.isPending}
						onClick={() =>
							void runAction(copy.mutateAsync, resume.id, 'Копия создана.')
						}
					>
						<Copy aria-hidden='true' />
						Копия
					</Button>
					{resume.status === 'DRAFT' ? (
						<Button
							type='button'
							size='sm'
							disabled={publish.isPending}
							onClick={() =>
								void runAction(
									publish.mutateAsync,
									resume.id,
									'Резюме опубликовано.',
								)
							}
						>
							Опубликовать
						</Button>
					) : null}
					{resume.status === 'PUBLISHED' ? (
						<Button
							type='button'
							variant='secondary'
							size='sm'
							disabled={unpublish.isPending}
							onClick={() =>
								void runAction(
									unpublish.mutateAsync,
									resume.id,
									'Резюме снято с публикации.',
								)
							}
						>
							Снять
						</Button>
					) : null}
					{resume.status !== 'ARCHIVED' ? (
						<Button
							type='button'
							variant='outline'
							size='sm'
							disabled={archive.isPending}
							onClick={() =>
								window.confirm('Переместить резюме в архив?')
									? void runAction(
											archive.mutateAsync,
											resume.id,
											'Резюме архивировано.',
										)
									: undefined
							}
						>
							В архив
						</Button>
					) : null}
					{resume.status === 'DRAFT' ? (
						<Button
							type='button'
							variant='destructive'
							size='icon-sm'
							aria-label='Удалить черновик резюме'
							disabled={remove.isPending}
							onClick={() =>
								window.confirm('Удалить черновик резюме?')
									? void runAction(
											remove.mutateAsync,
											resume.id,
											'Черновик удалён.',
										)
									: undefined
							}
						>
							<Trash2 aria-hidden='true' />
						</Button>
					) : null}
				</div>
			</div>
		</li>
	)
}
