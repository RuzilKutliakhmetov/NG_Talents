import {
	getCertificationLabel,
	getEmploymentLabel,
	getRegionLabel,
	getRequirementLabel,
	getWorkFormatLabel,
} from '@features/vacancies/helpers'
import { fieldNames } from '@features/moderation/helpers'
import { diffWordsWithSpace } from 'diff'

function display(key: string, value: unknown): string {
	if (value == null) return ''
	if (typeof value === 'boolean') return value ? 'Да' : 'Нет'
	if (Array.isArray(value))
		return value
			.map(item => {
				if (!item || typeof item !== 'object') return String(item)
				const { type, name, description, required } = item
				const label =
					key === 'certifications'
						? getCertificationLabel(type)
						: key === 'requirements'
							? getRequirementLabel(type)
							: type
				return (
					[
						name ?? item.fileName,
						label ?? type,
						description,
						typeof required === 'boolean'
							? required
								? 'Обязательно'
								: 'Необязательно'
							: null,
						item.size != null ? item.size + ' Б' : null,
						item.id,
					]
						.filter(Boolean)
						.join(' · ') || JSON.stringify(item)
				)
			})
			.join('\n')
	if (typeof value === 'string') {
		if (key === 'locationRegion') return getRegionLabel(value) || value
		if (key === 'employmentType') return getEmploymentLabel(value) || value
		if (key === 'workFormat') return getWorkFormatLabel(value) || value
	}
	return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

export function FieldDifference({
	field,
	a,
	b,
}: {
	field: string
	a: unknown
	b: unknown
}) {
	const old = display(field, a),
		current = display(field, b)
	const chunks = diffWordsWithSpace(old, current, { maxEditLength: 500 }) ?? [
		{ removed: true, added: false, value: old },
		{ added: true, removed: false, value: current },
	]
	return (
		<div className='border-t pt-3'>
			<h3 className='mb-2 font-semibold'>{fieldNames[field] || field}</h3>
			<div className='grid gap-3 whitespace-pre-wrap md:grid-cols-2'>
				<div>
					<small className='block text-muted-foreground'>Было</small>
					{old
						? chunks.map((part, i) =>
								part.added ? null : part.removed ? (
									<del key={i} className='bg-rose-100 text-rose-950'>
										{part.value}
									</del>
								) : (
									part.value
								),
							)
						: '—'}
				</div>
				<div>
					<small className='block text-muted-foreground'>Стало</small>
					{current
						? chunks.map((part, i) =>
								part.removed ? null : part.added ? (
									<ins key={i} className='bg-emerald-100 text-emerald-950'>
										{part.value}
									</ins>
								) : (
									part.value
								),
							)
						: '—'}
				</div>
			</div>
		</div>
	)
}
