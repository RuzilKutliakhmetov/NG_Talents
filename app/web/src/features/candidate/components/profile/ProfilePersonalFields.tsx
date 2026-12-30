import { buttonVariants } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Checkbox } from '@/components/ui/Checkbox'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import {
	type EmploymentType,
	type WorkFormat,
} from '@/types/vacancies.interface'
import { profileValues } from '@features/candidate/helpers'
import Link from 'next/link'

type ProfileValues = ReturnType<typeof profileValues>
interface ProfilePersonalFieldsProps {
	dirty: boolean
	values: ProfileValues
	setValue: <K extends keyof ProfileValues>(
		key: K,
		value: ProfileValues[K],
	) => void
}

export function ProfilePersonalFields({
	dirty,
	values,
	setValue,
}: ProfilePersonalFieldsProps) {
	return (
		<Card>
			<CardHeader className='sm:flex-row sm:items-center sm:justify-between'>
				<div>
					<CardTitle>Личные данные</CardTitle>
					{dirty ? (
						<p className='text-sm text-amber-700'>
							Есть несохранённые изменения
						</p>
					) : null}
				</div>
				<Link
					href='/candidate/resumes'
					className={buttonVariants({ variant: 'outline', size: 'sm' })}
				>
					Мои резюме
				</Link>
			</CardHeader>
			<CardContent>
				<div className='grid gap-5'>
					<label className='grid gap-2 text-sm font-medium'>
						Профессия
						<Input
							value={values.desiredPosition}
							maxLength={200}
							onChange={event =>
								setValue('desiredPosition', event.currentTarget.value)
							}
						/>
					</label>
					<label className='grid gap-2 text-sm font-medium'>
						Город проживания
						<Input
							value={values.city}
							maxLength={100}
							onChange={event => setValue('city', event.currentTarget.value)}
						/>
					</label>
					<label className='grid gap-2 text-sm font-medium'>
						О себе
						<Textarea
							value={values.about}
							maxLength={5000}
							onChange={event => setValue('about', event.currentTarget.value)}
						/>
					</label>
					<div className='grid gap-4 sm:grid-cols-2'>
						<label className='grid gap-2 text-sm font-medium'>
							Тип занятости
							<select
								className='h-9 rounded-md border border-input bg-background px-3 text-sm'
								value={values.employmentType}
								onChange={event =>
									setValue(
										'employmentType',
										event.currentTarget.value as EmploymentType | '',
									)
								}
							>
								<option value=''>Не указано</option>
								<option value='SHIFT'>Сменный график</option>
								<option value='PERMANENT'>Постоянная</option>
								<option value='PROJECT'>Проектная</option>
								<option value='PART_TIME'>Частичная</option>
								<option value='TEMPORARY'>Временная</option>
							</select>
						</label>
						<label className='grid gap-2 text-sm font-medium'>
							Формат работы
							<select
								className='h-9 rounded-md border border-input bg-background px-3 text-sm'
								value={values.workFormat}
								onChange={event =>
									setValue(
										'workFormat',
										event.currentTarget.value as WorkFormat | '',
									)
								}
							>
								<option value=''>Не указано</option>
								<option value='ONSITE'>Офис</option>
								<option value='HYBRID'>Гибридный</option>
								<option value='REMOTE'>Удалённый</option>
							</select>
						</label>
					</div>
					<div className='grid gap-3 sm:grid-cols-2'>
						<label className='flex items-center gap-2 text-sm'>
							<Checkbox
								checked={values.readyToRelocate}
								onCheckedChange={checked =>
									setValue('readyToRelocate', Boolean(checked))
								}
							/>
							Готов к переезду
						</label>
						<label className='flex items-center gap-2 text-sm'>
							<Checkbox
								checked={values.readyForTrips}
								onCheckedChange={checked =>
									setValue('readyForTrips', Boolean(checked))
								}
							/>
							Готов к командировкам
						</label>
						<label className='flex items-center gap-2 text-sm'>
							<Checkbox
								checked={values.isPublic}
								onCheckedChange={checked =>
									setValue('isPublic', Boolean(checked))
								}
							/>
							Профиль виден работодателям
						</label>
						<label className='flex items-center gap-2 text-sm'>
							<Checkbox
								checked={values.showContacts}
								onCheckedChange={checked =>
									setValue('showContacts', Boolean(checked))
								}
							/>
							Показывать контакты
						</label>
						<label className='flex items-center gap-2 text-sm sm:col-span-2'>
							<Checkbox
								checked={values.hideFromEmployers}
								onCheckedChange={checked =>
									setValue('hideFromEmployers', Boolean(checked))
								}
							/>
							Скрыть профиль от работодателей
						</label>
					</div>
				</div>
			</CardContent>
		</Card>
	)
}
