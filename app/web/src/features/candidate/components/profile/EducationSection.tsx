import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Checkbox } from '@/components/ui/Checkbox'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { type CandidateEducation } from '@/types/candidate.interface'
import { profileItemActions } from '@features/candidate/helpers'
import { type Dispatch, type SetStateAction } from 'react'

export function EducationSection({
	items,
	setItems,
}: {
	items: CandidateEducation[]
	setItems: Dispatch<SetStateAction<CandidateEducation[]>>
}) {
	const { update, remove } = profileItemActions(setItems)
	return (
		<Card>
			<CardHeader className='flex-row items-center justify-between'>
				<CardTitle>Образование</CardTitle>
				<Button
					type='button'
					variant='outline'
					size='sm'
					onClick={() =>
						setItems(current => [
							...current,
							{
								id: crypto.randomUUID(),
								institution: '',
								faculty: null,
								specialization: '',
								degree: null,
								startDate: null,
								endDate: null,
								isIncomplete: false,
								description: null,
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
								value={item.institution}
								maxLength={300}
								aria-label='Учебное заведение'
								placeholder='Учебное заведение'
								onChange={event =>
									update(index, { institution: event.currentTarget.value })
								}
							/>
							<Input
								value={item.faculty ?? ''}
								maxLength={300}
								aria-label='Факультет'
								placeholder='Факультет'
								onChange={event =>
									update(index, { faculty: event.currentTarget.value || null })
								}
							/>
							<Input
								value={item.specialization}
								maxLength={300}
								aria-label='Специальность'
								placeholder='Специальность'
								onChange={event =>
									update(index, { specialization: event.currentTarget.value })
								}
							/>
							<Input
								value={item.degree ?? ''}
								maxLength={150}
								aria-label='Уровень образования'
								placeholder='Уровень образования'
								onChange={event =>
									update(index, { degree: event.currentTarget.value || null })
								}
							/>
							<Input
								type='date'
								aria-label='Начало обучения'
								value={item.startDate?.slice(0, 10) ?? ''}
								onChange={event =>
									update(index, {
										startDate: event.currentTarget.value || null,
									})
								}
							/>
							<Input
								type='date'
								aria-label='Окончание обучения'
								value={item.endDate?.slice(0, 10) ?? ''}
								disabled={item.isIncomplete}
								onChange={event =>
									update(index, { endDate: event.currentTarget.value || null })
								}
							/>
						</div>
						<label className='flex items-center gap-2 text-sm'>
							<Checkbox
								checked={item.isIncomplete}
								onCheckedChange={checked =>
									update(index, {
										isIncomplete: Boolean(checked),
										endDate: checked ? null : item.endDate,
									})
								}
							/>
							Незавершённое образование
						</label>
						<Textarea
							value={item.description ?? ''}
							maxLength={5000}
							aria-label='Дополнительная информация'
							placeholder='Дополнительная информация'
							onChange={event =>
								update(index, { description: event.currentTarget.value })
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
						Образование не добавлено.
					</p>
				) : null}
			</CardContent>
		</Card>
	)
}
