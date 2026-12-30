import {
	ApplicationInfo,
	ApplicationText,
} from '@features/applications/components/shared'

export function ResumeSnapshot({
	snapshot,
}: {
	snapshot: Record<string, unknown>
}) {
	const desiredPosition =
		typeof snapshot.desiredPosition === 'string'
			? snapshot.desiredPosition
			: null
	const summary = typeof snapshot.summary === 'string' ? snapshot.summary : null
	const city = typeof snapshot.city === 'string' ? snapshot.city : null
	const desiredSalary =
		typeof snapshot.desiredSalary === 'number'
			? snapshot.desiredSalary
			: typeof snapshot.desiredSalaryMin === 'number'
				? snapshot.desiredSalaryMin
				: typeof snapshot.desiredSalaryMax === 'number'
					? snapshot.desiredSalaryMax
					: null
	const experiences = Array.isArray(snapshot.experiences)
		? snapshot.experiences
		: []
	const educations = Array.isArray(snapshot.educations)
		? snapshot.educations
		: []

	return (
		<div className='mt-4 space-y-4'>
			{desiredPosition ? (
				<ApplicationText title='Профессия' text={desiredPosition} />
			) : null}
			{city ? <ApplicationInfo label='Город' value={city} /> : null}
			{desiredSalary ? (
				<ApplicationInfo
					label='Желаемая зарплата'
					value={`${desiredSalary.toLocaleString('ru-RU')} ₽`}
				/>
			) : null}
			{summary ? (
				<ApplicationText title='Профессиональное резюме' text={summary} />
			) : null}
			{experiences.length ? (
				<section>
					<h3 className='font-semibold'>Опыт работы</h3>
					<ul className='mt-3 space-y-3'>
						{experiences.map((experience, index) => {
							if (typeof experience !== 'object' || experience === null) {
								return null
							}
							const item = experience as Record<string, unknown>
							const companyName =
								typeof item.companyName === 'string' ? item.companyName : ''
							const position =
								typeof item.position === 'string' ? item.position : ''
							const description =
								typeof item.description === 'string' ? item.description : null
							return (
								<li key={index} className='rounded-md border p-3'>
									<p className='font-medium'>
										{[position, companyName].filter(Boolean).join(' · ')}
									</p>
									{description ? (
										<p className='mt-1 whitespace-pre-wrap text-sm text-muted-foreground'>
											{description}
										</p>
									) : null}
								</li>
							)
						})}
					</ul>
				</section>
			) : null}
			{educations.length ? (
				<section>
					<h3 className='font-semibold'>Образование</h3>
					<ul className='mt-3 space-y-3'>
						{educations.map((education, index) => {
							if (typeof education !== 'object' || education === null) {
								return null
							}
							const item = education as Record<string, unknown>
							const institution =
								typeof item.institution === 'string' ? item.institution : ''
							const specialization =
								typeof item.specialization === 'string'
									? item.specialization
									: ''
							const degree =
								typeof item.degree === 'string' ? item.degree : null
							return (
								<li key={index} className='rounded-md border p-3'>
									<p className='font-medium'>
										{[institution, degree].filter(Boolean).join(' · ') ||
											'Учебное заведение'}
									</p>
									{specialization ? (
										<p className='mt-1 text-sm text-muted-foreground'>
											{specialization}
										</p>
									) : null}
								</li>
							)
						})}
					</ul>
				</section>
			) : null}
		</div>
	)
}
