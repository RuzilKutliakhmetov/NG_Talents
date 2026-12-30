import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Textarea } from '@/components/ui/Textarea'
import { FormField } from '@features/employer/components/shared'
import { useVacancyFormContext } from '@features/employer/hooks'
import { useFieldArray } from 'react-hook-form'
import { CheckboxField } from './CheckboxField'
import { SectionHeading } from './SectionHeading'
import { VacancyCertificationFields } from './VacancyCertificationFields'

export function VacancyRequirementFields() {
	const {
		register,
		control,
		formState: { errors },
	} = useVacancyFormContext()
	const requirementsArray = useFieldArray({
		control,
		name: 'requirementsList',
	})
	return (
		<Card className='gap-5 p-5 sm:p-6'>
			<SectionHeading title='03  Требования и условия' />
			<FormField
				idPrefix='vacancy-'
				label='Требования к кандидату'
				error={errors.requirements?.message}
			>
				<Textarea rows={4} maxLength={10000} {...register('requirements')} />
			</FormField>
			<FormField
				idPrefix='vacancy-'
				label='Условия работы'
				error={errors.conditions?.message}
			>
				<Textarea rows={4} maxLength={10000} {...register('conditions')} />
			</FormField>
			<div className='space-y-3'>
				<div className='flex flex-wrap items-center justify-between gap-2'>
					<h3 className='font-medium'>Список требований</h3>
					<Button
						type='button'
						variant='outline'
						size='sm'
						onClick={() =>
							requirementsArray.append({ text: '', isRequired: true })
						}
					>
						Добавить требование
					</Button>
				</div>
				{requirementsArray.fields.map((field, index) => (
					<div
						key={field.id}
						className='grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_auto_auto]'
					>
						<div>
							<Label htmlFor={`requirement-${index}`}>Требование</Label>
							<Input
								id={`requirement-${index}`}
								maxLength={1000}
								{...register(`requirementsList.${index}.text`)}
								aria-invalid={Boolean(errors.requirementsList?.[index]?.text)}
							/>
							{errors.requirementsList?.[index]?.text?.message ? (
								<p className='mt-1 text-xs text-destructive'>
									{errors.requirementsList[index]?.text?.message}
								</p>
							) : null}
						</div>
						<CheckboxField
							label='Обязательное'
							id={`requirement-required-${index}`}
							{...register(`requirementsList.${index}.isRequired`)}
						/>
						<Button
							type='button'
							variant='ghost'
							size='sm'
							onClick={() => requirementsArray.remove(index)}
						>
							Удалить
						</Button>
					</div>
				))}
			</div>
			<VacancyCertificationFields />
		</Card>
	)
}
