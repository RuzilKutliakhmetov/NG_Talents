import { type ReactNode } from 'react'

export function ReviewInfoItem({
	label,
	value,
}: {
	label: string
	value: ReactNode
}) {
	return (
		<div className='min-w-0'>
			<dt className='text-xs font-medium text-muted-foreground'>{label}</dt>
			<dd className='mt-1 whitespace-pre-wrap wrap-break-word text-sm'>
				{value ?? 'Не указано'}
			</dd>
		</div>
	)
}
