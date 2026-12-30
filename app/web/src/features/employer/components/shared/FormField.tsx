import { Label } from '@/components/ui/Label'
import { cloneElement, type ReactElement } from 'react'

export function FormField({
	label,
	error,
	required = false,
	idPrefix = '',
	hint,
	className,
	children,
}: {
	label: string
	error?: string
	required?: boolean
	idPrefix?: string
	hint?: string
	className?: string
	children: ReactElement<{ id?: string }>
}) {
	const id = idPrefix + label.toLowerCase().replaceAll(' ', '-')
	return (
		<div className={`space-y-2 ${className ?? ''}`}>
			<Label htmlFor={id}>
				{label}
				{required ? ' *' : ''}
			</Label>
			{cloneElement(children, { id })}
			{hint ? <p className='text-xs text-muted-foreground'>{hint}</p> : null}
			{error ? (
				<p className='text-xs text-destructive' role='alert'>
					{error}
				</p>
			) : null}
		</div>
	)
}
