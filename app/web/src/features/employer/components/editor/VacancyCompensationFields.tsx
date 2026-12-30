import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { FormField } from '@features/employer/components/shared'
import { useVacancyFormContext } from '@features/employer/hooks'
import { SectionHeading } from './SectionHeading'
import { selectClassName } from './styles'

export function VacancyCompensationFields() {
	const {
		register,
		formState: { errors },
	} = useVacancyFormContext()
	return (
		<Card className='gap-5 rounded-2xl border p-5 shadow-none sm:p-6'>
			<SectionHeading title='02  Компенсация и описание' />
			<div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
				<FormField
					idPrefix='vacancy-'
					label='Зарплата от'
					error={errors.salaryMin?.message}
				>
					<Input
						type='text'
						inputMode='numeric'
						aria-invalid={Boolean(errors.salaryMin)}
						{...register('salaryMin')}
					/>
				</FormField>
				<FormField
					idPrefix='vacancy-'
					label='Зарплата до'
					error={errors.salaryMax?.message}
				>
					<Input
						type='text'
						inputMode='numeric'
						aria-invalid={Boolean(errors.salaryMax)}
						{...register('salaryMax')}
					/>
				</FormField>
				<FormField
					idPrefix='vacancy-'
					label='Валюта'
					error={errors.salaryCurrency?.message}
					hint='Код валюты, например RUB.'
				>
					<Input maxLength={8} {...register('salaryCurrency')} />
				</FormField>
				<FormField idPrefix='vacancy-' label='Указание зарплаты'>
					<select className={selectClassName} {...register('salaryGross')}>
						<option value=''>Не указано</option>
						<option value='gross'>До вычета налогов</option>
						<option value='net'>На руки</option>
					</select>
				</FormField>
			</div>
			<FormField
				idPrefix='vacancy-'
				label='Описание'
				required
				hint='До 20 000 символов.'
				error={errors.description?.message}
			>
				<Textarea
					rows={7}
					maxLength={20000}
					aria-invalid={Boolean(errors.description)}
					{...register('description')}
				/>
			</FormField>
		</Card>
	)
}
