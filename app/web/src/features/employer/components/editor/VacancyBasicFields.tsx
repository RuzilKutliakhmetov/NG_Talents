import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import {
	EMPLOYMENT_TYPES,
	VACANCY_REGIONS,
	WORK_FORMATS,
} from '@/constants/employer.constants'
import { FormField } from '@features/employer/components/shared'
import { useVacancyFormContext } from '@features/employer/hooks'
import {
	getEmploymentLabel,
	getRegionLabel,
	getWorkFormatLabel,
} from '@features/vacancies/helpers'
import { SectionHeading } from './SectionHeading'
import { selectClassName } from './styles'

export function VacancyBasicFields() {
	const {
		register,
		formState: { errors },
	} = useVacancyFormContext()
	return (
		<Card className='gap-5 rounded-2xl border p-5 shadow-none sm:p-6'>
			<SectionHeading title='01  Основные параметры' />
			<div className='grid gap-4 sm:grid-cols-2'>
				<FormField
					idPrefix='vacancy-'
					label='Название вакансии'
					required
					error={errors.title?.message}
				>
					<Input
						maxLength={200}
						aria-invalid={Boolean(errors.title)}
						{...register('title')}
					/>
				</FormField>
				<FormField
					idPrefix='vacancy-'
					label='Регион'
					required
					error={errors.locationRegion?.message}
				>
					<select className={selectClassName} {...register('locationRegion')}>
						<option value=''>Выберите регион</option>
						{VACANCY_REGIONS.map(region => (
							<option key={region} value={region}>
								{getRegionLabel(region)}
							</option>
						))}
					</select>
				</FormField>
				<FormField
					idPrefix='vacancy-'
					label='Город'
					error={errors.locationCity?.message}
				>
					<Input maxLength={200} {...register('locationCity')} />
				</FormField>
				<FormField
					idPrefix='vacancy-'
					label='Адрес'
					error={errors.locationAddress?.message}
				>
					<Input maxLength={500} {...register('locationAddress')} />
				</FormField>
				<FormField
					idPrefix='vacancy-'
					label='График'
					error={errors.schedule?.message}
				>
					<Input
						maxLength={300}
						placeholder='Например, 30/30'
						{...register('schedule')}
					/>
				</FormField>
				<FormField
					idPrefix='vacancy-'
					label='Тип занятости'
					required
					error={errors.employmentType?.message}
				>
					<select className={selectClassName} {...register('employmentType')}>
						<option value=''>Выберите тип</option>
						{EMPLOYMENT_TYPES.map(type => (
							<option value={type} key={type}>
								{getEmploymentLabel(type)}
							</option>
						))}
					</select>
				</FormField>
				<FormField
					idPrefix='vacancy-'
					label='Формат работы'
					error={errors.workFormat?.message}
				>
					<select className={selectClassName} {...register('workFormat')}>
						<option value=''>Не указан</option>
						{WORK_FORMATS.map(format => (
							<option value={format} key={format}>
								{getWorkFormatLabel(format)}
							</option>
						))}
					</select>
				</FormField>
			</div>
		</Card>
	)
}
