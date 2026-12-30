import { Card } from '@/components/ui/Card'
import { useVacancyFormContext } from '@features/employer/hooks'
import { CheckboxField } from './CheckboxField'
import { SectionHeading } from './SectionHeading'

export function VacancyBenefitFields() {
	const { register } = useVacancyFormContext()
	return (
		<Card className='gap-4 p-5 sm:p-6'>
			<SectionHeading title='04  Дополнительные преимущества' />
			<CheckboxField
				label='Предоставляется жильё'
				{...register('housingProvided')}
			/>
			<CheckboxField
				label='Оплачивается перелёт и проезд'
				{...register('travelProvided')}
			/>

			<CheckboxField
				label='Предоставляется медицинская страховка'
				{...register('medicalInsurance')}
			/>
		</Card>
	)
}
