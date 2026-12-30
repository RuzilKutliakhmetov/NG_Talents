import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { type CandidateProfilePortfolioLink } from '@/types/candidate.interface'
import { profileItemActions } from '@features/candidate/helpers'
import { type Dispatch, type SetStateAction } from 'react'

export function PortfolioSection({
	items,
	setItems,
}: {
	items: CandidateProfilePortfolioLink[]
	setItems: Dispatch<SetStateAction<CandidateProfilePortfolioLink[]>>
}) {
	const { update, remove } = profileItemActions(setItems)
	return (
		<Card>
			<CardHeader className='flex-row items-center justify-between'>
				<CardTitle>Портфолио</CardTitle>
				<Button
					type='button'
					variant='outline'
					size='sm'
					onClick={() =>
						setItems(current => [
							...current,
							{
								id: crypto.randomUUID(),
								title: '',
								description: null,
								url: '',
								technologies: [],
								sortOrder: current.length,
							},
						])
					}
				>
					Добавить проект
				</Button>
			</CardHeader>
			<CardContent className='space-y-4'>
				{items.map((item, index) => (
					<div key={item.id} className='grid gap-3 rounded-lg border p-4'>
						<div className='grid gap-3 sm:grid-cols-2'>
							<Input
								value={item.title}
								maxLength={200}
								aria-label='Название проекта'
								placeholder='Название проекта'
								onChange={event =>
									update(index, { title: event.currentTarget.value })
								}
							/>
							<Input
								type='url'
								value={item.url}
								maxLength={2084}
								aria-label='URL проекта'
								placeholder='URL проекта'
								onChange={event =>
									update(index, { url: event.currentTarget.value })
								}
							/>
						</div>
						<Textarea
							value={item.description ?? ''}
							maxLength={5000}
							aria-label='Описание проекта'
							placeholder='Описание проекта'
							onChange={event =>
								update(index, {
									description: event.currentTarget.value || null,
								})
							}
						/>
						<Input
							value={item.technologies.join(',')}
							aria-label='Используемые технологии'
							placeholder='Используемые технологии'
							onChange={event =>
								update(index, {
									technologies: event.currentTarget.value.split(','),
								})
							}
						/>
						<div className='flex justify-end'>
							<Button
								type='button'
								variant='destructive'
								size='sm'
								onClick={() => remove(index)}
							>
								Удалить
							</Button>
						</div>
					</div>
				))}
				{items.length === 0 ? (
					<p className='text-sm text-muted-foreground'>
						Проекты портфолио не добавлены.
					</p>
				) : null}
			</CardContent>
		</Card>
	)
}
