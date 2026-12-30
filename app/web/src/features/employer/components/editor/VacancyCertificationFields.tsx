import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { CERTIFICATION_TYPES } from '@/constants/employer.constants'
import { useVacancyFormContext } from '@features/employer/hooks'
import { useFieldArray } from 'react-hook-form'
import { CheckboxField } from './CheckboxField'
import { selectClassName } from './styles'

const certificationLabels: Record<
	(typeof CERTIFICATION_TYPES)[number],
	string
> = {
	A1: 'A1',
	B1_1: 'B1.1',
	ELECTRICAL_SAFETY: 'Электробезопасность',
	NAKS: 'НАКС',
	OTHER: 'Другой',
}

export function VacancyCertificationFields() {
	const {
		register,
		control,
		formState: { errors },
	} = useVacancyFormContext()
	const certificationsArray = useFieldArray({
		control,
		name: 'certifications',
	})
	return (
		<div className='space-y-3 border-t pt-5'>
			<div className='flex flex-wrap items-center justify-between gap-2'>
				<h3 className='font-medium'>Сертификаты</h3>
				<Button
					type='button'
					variant='outline'
					size='sm'
					onClick={() =>
						certificationsArray.append({
							type: '',
							name: '',
							isRequired: true,
						})
					}
				>
					Добавить сертификат
				</Button>
			</div>
			{certificationsArray.fields.map((field, index) => (
				<div
					key={field.id}
					className='grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_auto_auto]'
				>
					<div>
						<Label htmlFor={`certification-${index}`}>Тип</Label>
						<select
							id={`certification-${index}`}
							className={selectClassName}
							{...register(`certifications.${index}.type`)}
						>
							<option value=''>Выберите тип</option>
							{CERTIFICATION_TYPES.map(type => (
								<option key={type} value={type}>
									{certificationLabels[type]}
								</option>
							))}
						</select>
						{errors.certifications?.[index]?.type?.message ? (
							<p className='mt-1 text-xs text-destructive'>
								{errors.certifications[index]?.type?.message}
							</p>
						) : null}
					</div>
					<div>
						<Label htmlFor={`certification-name-${index}`}>Название</Label>
						<Input
							id={`certification-name-${index}`}
							maxLength={300}
							{...register(`certifications.${index}.name`)}
						/>
					</div>
					<CheckboxField
						label='Обязательный'
						id={`certification-required-${index}`}
						{...register(`certifications.${index}.isRequired`)}
					/>
					<Button
						type='button'
						variant='ghost'
						size='sm'
						onClick={() => certificationsArray.remove(index)}
					>
						Удалить
					</Button>
				</div>
			))}
		</div>
	)
}
