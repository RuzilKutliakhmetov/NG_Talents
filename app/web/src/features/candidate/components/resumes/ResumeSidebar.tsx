import { CompactPanel } from '@/components/compact-panel'
import { Card } from '@/components/ui/Card'
import { Checkbox } from '@/components/ui/Checkbox'
import { type StructuredResume } from '@/types/candidate.interface'
import Link from 'next/link'

interface ResumeSidebarProps {
	resume?: StructuredResume
	dirty: boolean
	visible: boolean
	disabled: boolean
	isPublic: boolean
	onVisibilityChange: (value: boolean) => void
}

export function ResumeSidebar({
	resume,
	dirty,
	visible,
	disabled,
	isPublic,
	onVisibilityChange,
}: ResumeSidebarProps) {
	return (
		<aside className='order-first space-y-4 lg:sticky lg:top-5 lg:order-last'>
			<CompactPanel
				label={
					'Готовность и видимость' +
					(resume?.completion ? ' · ' + resume.completion.percent + '%' : '')
				}
			>
				<Card className='gap-4 p-5'>
					<h2 className='text-xl font-bold'>Готовность резюме</h2>
					{resume?.completion ? (
						<>
							<strong className='text-3xl text-primary'>
								{resume.completion.percent}%
							</strong>
							<progress
								aria-label='Готовность резюме'
								className='h-2 w-full accent-primary'
								value={resume.completion.percent}
								max={100}
							/>
							<p className='text-sm'>
								{resume.completion.canPublish
									? 'Обязательные разделы заполнены'
									: 'Заполните обязательные разделы для публикации'}
							</p>
							{dirty && (
								<p className='text-xs text-muted-foreground'>
									Оценка обновится после сохранения.
								</p>
							)}
							{resume.completion.sections.map(section => (
								<a
									key={section.key}
									className={
										section.complete
											? 'text-sm text-success'
											: 'text-sm text-blue-700 underline'
									}
									href={
										'#' +
										(['main', 'skills'].includes(section.key)
											? section.key
											: 'shared')
									}
								>
									{section.complete ? '✓ ' : '+ '}
									{section.title}
								</a>
							))}
						</>
					) : (
						<p className='text-sm'>
							Сохраните черновик, чтобы проверить готовность.
						</p>
					)}
					<div className='space-y-2 rounded-xl bg-muted p-4 text-sm'>
						<h3 className='font-semibold'>Видимость</h3>
						<label className='flex items-center gap-2'>
							<Checkbox
								disabled={disabled}
								checked={isPublic}
								onCheckedChange={value => onVisibilityChange(Boolean(value))}
							/>
							Показывать работодателям
						</label>
						<p>
							{!visible
								? 'Профиль скрыт настройками'
								: !isPublic
									? 'Резюме скрыто'
									: resume?.status === 'PUBLISHED'
										? 'Резюме опубликовано'
										: 'Доступно после публикации'}
						</p>
						<Link
							href='/candidate/profile'
							target='_blank'
							className='text-primary underline'
						>
							Настройки профиля ↗
						</Link>
					</div>
				</Card>
			</CompactPanel>
		</aside>
	)
}
