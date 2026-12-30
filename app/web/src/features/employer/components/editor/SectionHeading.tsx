export function SectionHeading({
	title,
	description,
}: {
	title: string
	description?: string
}) {
	return (
		<header>
			<h2 className='text-lg font-semibold'>{title}</h2>
			{description ? (
				<p className='mt-1 text-sm text-muted-foreground'>{description}</p>
			) : null}
		</header>
	)
}
