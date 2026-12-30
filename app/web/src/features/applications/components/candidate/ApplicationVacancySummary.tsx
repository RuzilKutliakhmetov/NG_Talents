import { Card } from '@/components/ui/Card'
import { type PublicVacancy } from '@/types/vacancies.interface'
import {
	formatSalary,
	getEmploymentLabel,
	getWorkFormatLabel,
} from '@features/vacancies/helpers'

export function ApplicationVacancySummary({
	vacancy,
}: {
	vacancy: PublicVacancy
}) {
	return (
		<Card className='order-first gap-4 rounded-2xl border p-6 wrap-anywhere shadow-none lg:order-last'>
			<p className='text-sm text-muted-foreground'>
				{vacancy.employer.shortName || vacancy.employer.legalName}
			</p>
			<h2 className='text-xl font-bold'>{vacancy.title}</h2>
			<strong>
				{formatSalary(vacancy.salaryMin, vacancy.salaryMax, vacancy.currency)}
			</strong>
			<p className='text-sm'>
				{[
					vacancy.locationCity,
					getWorkFormatLabel(vacancy.workFormat),
					getEmploymentLabel(vacancy.employmentType),
				]
					.filter(Boolean)
					.join(' · ')}
			</p>
			<div className='rounded-xl bg-muted p-4 text-sm'>
				<strong>Что дальше</strong>
				<p className='mt-1'>
					Статус заявки и ответ работодателя появятся в разделе «Отклики».
				</p>
			</div>
		</Card>
	)
}
