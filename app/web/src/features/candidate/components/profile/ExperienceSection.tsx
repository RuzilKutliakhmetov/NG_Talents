import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Checkbox } from '@/components/ui/Checkbox'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { type CandidateExperience } from '@/types/candidate.interface'
import { profileItemActions } from '@features/candidate/helpers'
import { type Dispatch, type SetStateAction } from 'react'

export function ExperienceSection({
	items,
	setItems,
}: {
	items: CandidateExperience[]
	setItems: Dispatch<SetStateAction<CandidateExperience[]>>
}) {
	const { update, remove } = profileItemActions(setItems)
	return (
		<Card>
			<CardHeader className='flex-row items-center justify-between'>
				<CardTitle>Опыт работы</CardTitle>
				<Button
					type='button'
					variant='outline'
					size='sm'
					onClick={() =>
						setItems(current => [
							...current,
							{
								id: crypto.randomUUID(),
								companyName: '',
								position: '',
								startDate: '',
								endDate: null,
								isCurrent: false,
								description: null,
								achievements: null,
								technologies: [],
								sortOrder: current.length,
							},
						])
					}
				>
					Добавить
				</Button>
			</CardHeader>
			<CardContent className='space-y-4'>
				{items.map((item, index) => (
					<div key={item.id} className='grid gap-3 rounded-lg border p-4'>
						<div className='grid gap-3 sm:grid-cols-2'>
							<Input
								value={item.companyName}
								maxLength={200}
								aria-label='Компания'
								placeholder='Компания'
								onChange={event =>
									update(index, { companyName: event.currentTarget.value })
								}
							/>
							<Input
								value={item.position}
								maxLength={200}
								aria-label='Должность'
								placeholder='Должность'
								onChange={event =>
									update(index, { position: event.currentTarget.value })
								}
							/>
							<Input
								type='date'
								aria-label='Начало работы'
								value={item.startDate.slice(0, 10)}
								onChange={event =>
									update(index, { startDate: event.currentTarget.value })
								}
							/>
							<Input
								type='date'
								aria-label='Окончание работы'
								value={item.endDate?.slice(0, 10) ?? ''}
								disabled={item.isCurrent}
								onChange={event =>
									update(index, {
										endDate: event.currentTarget.value || null,
									})
								}
							/>
						</div>
						<label className='flex items-center gap-2 text-sm'>
							<Checkbox
								checked={item.isCurrent}
								onCheckedChange={checked =>
									update(index, {
										isCurrent: Boolean(checked),
										endDate: checked ? null : item.endDate,
									})
								}
							/>
							Текущее место работы
						</label>
						<Textarea
							value={item.description ?? ''}
							maxLength={5000}
							aria-label='Обязанности'
							placeholder='Обязанности'
							onChange={event =>
								update(index, { description: event.currentTarget.value })
							}
						/>
						<Textarea
							value={item.achievements ?? ''}
							maxLength={5000}
							aria-label='Достижения'
							placeholder='Достижения'
							onChange={event =>
								update(index, { achievements: event.currentTarget.value })
							}
						/>
						<Input
							value={item.technologies.join(',')}
							aria-label='Технологии через запятую'
							placeholder='Технологии через запятую'
							onChange={event =>
								update(index, {
									technologies: event.currentTarget.value.split(','),
								})
							}
						/>
						<div className='flex justify-end gap-2'>
							<Button
								type='button'
								variant='outline'
								size='sm'
								disabled={index === 0}
								onClick={() =>
									setItems(current => {
										const next = [...current]
										;[next[index - 1], next[index]] = [
											next[index],
											next[index - 1],
										]
										return next.map((entry, sortOrder) => ({
											...entry,
											sortOrder,
										}))
									})
								}
							>
								Выше
							</Button>
							<Button
								type='button'
								variant='outline'
								size='sm'
								disabled={index === items.length - 1}
								onClick={() =>
									setItems(current => {
										const next = [...current]
										;[next[index], next[index + 1]] = [
											next[index + 1],
											next[index],
										]
										return next.map((entry, sortOrder) => ({
											...entry,
											sortOrder,
										}))
									})
								}
							>
								Ниже
							</Button>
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
					<p className='text-sm text-muted-foreground'>Опыт не добавлен.</p>
				) : null}
			</CardContent>
		</Card>
	)
}
