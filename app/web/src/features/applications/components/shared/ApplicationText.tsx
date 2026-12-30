export function ApplicationText({
	title,
	text,
}: {
	title: string
	text: string | null
}) {
	if (!text?.trim()) return null
	return (
		<section className='mt-5 border-t pt-4'>
			<h2 className='font-semibold'>{title}</h2>
			<p className='mt-2 whitespace-pre-wrap text-sm leading-6'>{text}</p>
		</section>
	)
}
