'use client'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import {
	CERTIFICATION_TYPES,
	EMPLOYMENT_TYPES,
	VACANCY_REGIONS,
	WORK_FORMATS,
} from '@/constants/vacancies.constants'
import type { VacancyListParams } from '@/types/vacancies.interface'
import {
	getEmploymentLabel,
	getRegionLabel,
	getWorkFormatLabel,
} from '@features/vacancies/helpers'
import { RotateCcw } from 'lucide-react'
import { useState } from 'react'

const selectClassName =
	'h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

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

function parseSalaryDraft(value: string): number | undefined | null {
	if (!value.trim()) return undefined
	if (!/^\d+$/.test(value.trim())) return null
	const parsed = Number(value)
	return Number.isSafeInteger(parsed) ? parsed : null
}

interface VacancyFiltersProps {
	filters: VacancyListParams
	onChange: (updates: Partial<VacancyListParams>) => void
	onReset: () => void
	invalidSalaryFromUrl: boolean
}

export function VacancyFilters({
	filters,
	onChange,
	onReset,
	invalidSalaryFromUrl,
}: VacancyFiltersProps) {
	const [salaryMin, setSalaryMin] = useState(
		filters.salaryMin === undefined ? '' : String(filters.salaryMin),
	)
	const [salaryMax, setSalaryMax] = useState(
		filters.salaryMax === undefined ? '' : String(filters.salaryMax),
	)

	const minValue = parseSalaryDraft(salaryMin)
	const maxValue = parseSalaryDraft(salaryMax)
	const salaryError =
		minValue === null || maxValue === null
			? 'Введите неотрицательное целое число.'
			: minValue !== undefined && maxValue !== undefined && minValue > maxValue
				? 'Минимальная зарплата не может быть выше максимальной.'
				: invalidSalaryFromUrl
					? 'Некорректный диапазон из адресной строки не применён.'
					: undefined

	return (
		<form
			className='grid gap-5 rounded-2xl border bg-card p-5'
			onSubmit={event => {
				event.preventDefault()
				if (
					minValue === null ||
					maxValue === null ||
					(minValue !== undefined &&
						maxValue !== undefined &&
						minValue > maxValue)
				)
					return
				onChange({ salaryMin: minValue, salaryMax: maxValue })
			}}
		>
			<div className='flex items-center justify-between'>
				<h2 className='text-xl font-bold'>Фильтры</h2>
				<Button
					type='button'
					variant='ghost'
					size='icon-sm'
					aria-label='Сбросить фильтры'
					onClick={onReset}
				>
					<RotateCcw />
				</Button>
			</div>
			<fieldset>
				<legend className='mb-2 text-sm font-semibold'>Уровень дохода</legend>
				<div className='flex gap-2'>
					<Input
						inputMode='numeric'
						placeholder='От'
						aria-label='Зарплата от'
						value={salaryMin}
						onChange={e => setSalaryMin(e.target.value)}
					/>
					<Input
						inputMode='numeric'
						placeholder='До'
						aria-label='Зарплата до'
						value={salaryMax}
						onChange={e => setSalaryMax(e.target.value)}
					/>
				</div>
				{salaryError && (
					<p role='alert' className='mt-2 text-xs text-destructive'>
						{salaryError}
					</p>
				)}
				<Button
					type='submit'
					className='mt-2 w-full'
					size='sm'
					variant='secondary'
				>
					Применить доход
				</Button>
			</fieldset>
			{(
				[
					{
						key: 'workFormat',
						title: 'Формат работы',
						options: WORK_FORMATS,
						label: getWorkFormatLabel,
					},
					{
						key: 'employmentType',
						title: 'Тип занятости',
						options: EMPLOYMENT_TYPES,
						label: getEmploymentLabel,
					},
				] as const
			).map(group => (
				<fieldset key={group.key} className='grid gap-2 text-sm'>
					<legend className='mb-2 font-semibold'>{group.title}</legend>
					{group.options.map(value => (
						<label key={value} className='flex items-center gap-2'>
							<input
								type='radio'
								name={group.key}
								checked={filters[group.key] === value}
								className='size-4 accent-primary'
								onChange={() => onChange({ [group.key]: value })}
							/>
							{group.label(value)}
						</label>
					))}
				</fieldset>
			))}
			<label className='space-y-1.5 text-sm font-medium'>
				Регион
				<select
					className={selectClassName}
					value={filters.locationRegion ?? ''}
					onChange={event =>
						onChange({
							locationRegion: (event.target.value || undefined) as
								| VacancyListParams['locationRegion']
								| undefined,
						})
					}
				>
					<option value=''>Все регионы</option>
					{VACANCY_REGIONS.map(region => (
						<option key={region} value={region}>
							{getRegionLabel(region)}
						</option>
					))}
				</select>
			</label>

			<label className='space-y-1.5 text-sm font-medium'>
				Сертификат
				<select
					className={selectClassName}
					value={filters.certification ?? ''}
					onChange={event =>
						onChange({
							certification: (event.target.value || undefined) as
								| VacancyListParams['certification']
								| undefined,
						})
					}
				>
					<option value=''>Любой сертификат</option>
					{CERTIFICATION_TYPES.map(type => (
						<option key={type} value={type}>
							{certificationLabels[type]}
						</option>
					))}
				</select>
			</label>
		</form>
	)
}
