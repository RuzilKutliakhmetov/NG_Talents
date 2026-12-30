import { type ReactNode } from 'react'

export function ResumeField({
	label,
	children,
}: {
	label: string
	children: ReactNode
}) {
	return (
		<label className='grid gap-2 text-sm font-medium'>
			{label}
			{children}
		</label>
	)
}
