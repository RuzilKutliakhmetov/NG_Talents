import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import {
	type EmploymentType,
	type WorkFormat,
} from '@/types/vacancies.interface'
import { resumeFormValues } from '@features/candidate/helpers'
import { FormEvent, type Dispatch, type SetStateAction } from 'react'
import { ResumeField } from './ResumeField'

type ResumeValues = ReturnType<typeof resumeFormValues>
interface ResumeMainFieldsProps {
	fullName: string
	email?: string | null
	values: ResumeValues
	setValues: Dispatch<SetStateAction<ResumeValues>>
	disabled: boolean
	onSubmit: (event: FormEvent) => void
}

export function ResumeMainFields({
	fullName,
	email,
	values,
	setValues,
	disabled,
	onSubmit,
}: ResumeMainFieldsProps) {
	const {
		desiredPosition,
		specialization,
		summary,
		desiredSalary,
		employmentType,
		workFormat,
		workSchedule,
		city,
	} = values
	function setValue<K extends keyof ResumeValues>(
		key: K,
		value: ResumeValues[K],
	) {
		setValues(prev => ({ ...prev, [key]: value }))
	}
	return (
		<Card id='main'>
			<CardHeader>
				<CardTitle>Основная информация</CardTitle>
			</CardHeader>
			<CardContent>
				<form id='resume-main' onSubmit={onSubmit}>
					<fieldset
						disabled={disabled}
						className='grid min-w-0 gap-4 sm:grid-cols-2'
					>
						<ResumeField label='Имя и фамилия'>
							<Input value={fullName} readOnly />
						</ResumeField>
						<ResumeField label='Желаемая должность'>
							<Input
								value={desiredPosition}
								maxLength={200}
								onChange={event =>
									setValue('desiredPosition', event.currentTarget.value)
								}
							/>
						</ResumeField>
						<ResumeField label='Специализация'>
							<Input
								value={specialization}
								maxLength={300}
								onChange={event =>
									setValue('specialization', event.currentTarget.value)
								}
							/>
						</ResumeField>
						<ResumeField label='Электронная почта'>
							<Input value={email ?? ''} readOnly />
						</ResumeField>
						<div className='sm:col-span-2'>
							<ResumeField label='Профессиональное описание'>
								<Textarea
									value={summary}
									maxLength={10000}
									onChange={event =>
										setValue('summary', event.currentTarget.value)
									}
								/>
							</ResumeField>
						</div>
						<div>
							<ResumeField label='Желаемая зарплата'>
								<div className='flex items-center gap-2'>
									<Input
										type='number'
										min={1}
										step={1}
										value={desiredSalary}
										onChange={event =>
											setValue('desiredSalary', event.currentTarget.value)
										}
									/>
									<span className='text-sm text-muted-foreground'>₽</span>
								</div>
							</ResumeField>
						</div>
						<div className='contents'>
							<ResumeField label='Тип занятости'>
								<select
									className='h-9 rounded-md border border-input bg-background px-3 text-sm'
									value={employmentType}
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
							</ResumeField>
							<ResumeField label='Формат работы'>
								<select
									className='h-9 rounded-md border border-input bg-background px-3 text-sm'
									value={workFormat}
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
							</ResumeField>
							<ResumeField label='Город'>
								<Input
									value={city}
									maxLength={100}
									onChange={event =>
										setValue('city', event.currentTarget.value)
									}
								/>
							</ResumeField>
							<ResumeField label='График работы'>
								<Input
									value={workSchedule}
									maxLength={300}
									onChange={event =>
										setValue('workSchedule', event.currentTarget.value)
									}
								/>
							</ResumeField>
						</div>
					</fieldset>
				</form>
			</CardContent>
		</Card>
	)
}
