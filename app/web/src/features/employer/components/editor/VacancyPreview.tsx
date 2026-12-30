import { CompactPanel } from '@/components/compact-panel'
import { Card } from '@/components/ui/Card'
import { useVacancyFormContext } from '@features/employer/hooks'
import { vacancyFormSchema } from '@features/employer/schemas'
import {
	formatSalary,
	getEmploymentLabel,
	getRegionLabel,
	getWorkFormatLabel,
} from '@features/vacancies/helpers'
import { useWatch } from 'react-hook-form'

export function VacancyPreview() {
	const { control } = useVacancyFormContext()
	const values = useWatch({ control })
	const valid = vacancyFormSchema.safeParse(values)
	const issues = new Set(
		valid.success ? [] : valid.error.issues.map(issue => issue.path[0]),
	)
	const checks = [
		['Название вакансии', !issues.has('title')],
		[
			'Занятость и регион',
			!issues.has('employmentType') && !issues.has('locationRegion'),
		],
		['Описание вакансии', !issues.has('description')],
		['Диапазон зарплаты', !issues.has('salaryMin') && !issues.has('salaryMax')],
		[
			'Требования и сертификаты',
			!issues.has('requirementsList') && !issues.has('certifications'),
		],
	] as const
	return (
		<aside className='order-first grid min-w-0 gap-5 lg:sticky lg:top-5 lg:order-last'>
			<CompactPanel label='Предпросмотр и проверка'>
				<Card className='gap-3 rounded-2xl border p-6 wrap-anywhere shadow-none'>
					<h2 className='w-fit rounded-md bg-secondary px-2 py-1 text-xs font-semibold tracking-wide text-primary uppercase'>
						Как увидит соискатель
					</h2>
					<strong className='text-xl'>
						{values.title?.trim() || 'Название вакансии'}
					</strong>
					<p className='font-bold'>
						{issues.has('salaryMax') || issues.has('salaryMin')
							? 'Проверьте диапазон зарплаты'
							: formatSalary(
									values.salaryMin ? Number(values.salaryMin) : null,
									values.salaryMax ? Number(values.salaryMax) : null,
									values.salaryCurrency?.trim() || 'RUB',
								)}
						{(values.salaryMin || values.salaryMax) &&
							(values.salaryGross === 'net'
								? ' на руки'
								: values.salaryGross === 'gross'
									? ' до вычета налогов'
									: '')}
					</p>
					<div className='flex flex-wrap gap-2'>
						{[
							values.locationCity ||
								(values.locationRegion &&
									getRegionLabel(values.locationRegion)),
							values.workFormat && getWorkFormatLabel(values.workFormat),
							values.employmentType &&
								getEmploymentLabel(values.employmentType),
							values.schedule,
						].map(
							(tag, i) =>
								tag && (
									<span
										key={i}
										className='rounded-md bg-muted px-2 py-1 text-xs'
									>
										{tag}
									</span>
								),
						)}
					</div>
					<p className='line-clamp-4 whitespace-pre-line text-sm text-muted-foreground'>
						{values.description || 'Здесь появится краткое описание вакансии.'}
					</p>
				</Card>
				<Card className='gap-3 rounded-2xl border p-6 shadow-none'>
					<h2 className='text-lg font-bold'>Перед публикацией</h2>
					{checks.map(([name, ok]) => (
						<p key={name} className='text-sm'>
							<span className={ok ? 'text-success' : 'text-warning'}>
								{ok ? '✓' : '○'}
							</span>{' '}
							{name}
						</p>
					))}
					<p role='status' className='text-sm text-muted-foreground'>
						{valid.success
							? 'Форма заполнена корректно.'
							: 'Проверьте заполнение полей.'}{' '}
						Вакансия станет доступна после одобрения модератором.
					</p>
				</Card>
			</CompactPanel>
		</aside>
	)
}
