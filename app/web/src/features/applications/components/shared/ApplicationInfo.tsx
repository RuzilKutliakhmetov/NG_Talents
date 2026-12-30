export function ApplicationInfo({
	label,
	value,
}: {
	label: string
	value: string
}) {
	return (
		<div>
			<dt className='text-xs font-medium text-muted-foreground'>{label}</dt>
			<dd className='mt-1 wrap-break-word text-sm'>{value}</dd>
		</div>
	)
}
