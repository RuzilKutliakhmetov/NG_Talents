import { Label } from '@/components/ui/Label'

export function CheckboxField({
	label,
	id,
	...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
	const fieldId = id ?? `check-${label.toLowerCase().replaceAll(' ', '-')}`
	return (
		<div className='flex items-center gap-2 self-end'>
			<input
				id={fieldId}
				type='checkbox'
				className='size-4 rounded border-input accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
				{...props}
			/>
			<Label htmlFor={fieldId} className='font-normal'>
				{label}
			</Label>
		</div>
	)
}
