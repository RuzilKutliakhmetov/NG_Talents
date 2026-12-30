import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { type PublicVacancy } from '@/types/vacancies.interface'
import {
	getCertificationLabel,
	getRequirementLabel,
} from '@features/vacancies/helpers'
import { DetailSection } from './DetailSection'

export function VacancyDescription({ vacancy }: { vacancy: PublicVacancy }) {
	const benefits = [
		vacancy.housingProvided ? 'Предоставляется жильё' : undefined,
		vacancy.flightProvided ? 'Оплачивается перелёт' : undefined,
		vacancy.travelProvided ? 'Оплачивается проезд' : undefined,
		vacancy.medicalInsurance ? 'Медицинская страховка' : undefined,
	].filter((benefit): benefit is string => Boolean(benefit))

	const requirements = (vacancy.requirements ?? []).filter(
		requirement => requirement.name?.trim() || requirement.description?.trim(),
	)
	const certifications = (vacancy.certifications ?? []).filter(
		certification =>
			certification.name?.trim() || getCertificationLabel(certification.type),
	)

	const skills = requirements.filter(item => item.type === 'SKILL' && item.name)
	return (
		<Card className='gap-6 rounded-2xl border p-5 shadow-none empty:hidden sm:p-7'>
			{vacancy.description?.trim() ? (
				<DetailSection title='О вакансии'>
					<p className='whitespace-pre-line text-foreground/85'>
						{vacancy.description}
					</p>
				</DetailSection>
			) : null}

			{vacancy.responsibilities?.trim() ? (
				<DetailSection title='Чем предстоит заниматься'>
					<p className='whitespace-pre-line text-foreground/85'>
						{vacancy.responsibilities}
					</p>
				</DetailSection>
			) : null}

			{vacancy.requirementsText?.trim() || requirements.length ? (
				<DetailSection title='Что для нас важно'>
					{vacancy.requirementsText?.trim() ? (
						<p className='mb-4 whitespace-pre-line text-foreground/85'>
							{vacancy.requirementsText}
						</p>
					) : null}
					{requirements.length ? (
						<ul className='space-y-3'>
							{requirements.map(requirement => (
								<li key={requirement.id} className='border-l-2 pl-4'>
									<p className='font-medium text-foreground'>
										{requirement.name}
										{requirement.required ? (
											<span className='ml-2 text-xs text-muted-foreground'>
												обязательно
											</span>
										) : null}
									</p>
									{requirement.type && getRequirementLabel(requirement.type) ? (
										<p className='text-xs'>
											{getRequirementLabel(requirement.type)}
										</p>
									) : null}
									{requirement.description?.trim() ? (
										<p>{requirement.description}</p>
									) : null}
								</li>
							))}
						</ul>
					) : null}
				</DetailSection>
			) : null}

			{certifications.length ? (
				<DetailSection title='Сертификаты'>
					<ul className='space-y-2'>
						{certifications.map(certification => (
							<li
								key={certification.id}
								className='flex flex-wrap items-center gap-2'
							>
								<span className='text-foreground'>
									{certification.name?.trim() ||
										getCertificationLabel(certification.type)}
								</span>
								<Badge variant='outline'>
									{certification.required ? 'Обязательный' : 'Необязательный'}
								</Badge>
							</li>
						))}
					</ul>
				</DetailSection>
			) : null}

			{vacancy.conditions?.trim() ? (
				<DetailSection title='Что мы предлагаем'>
					<p className='whitespace-pre-line text-foreground/85'>
						{vacancy.conditions}
					</p>
				</DetailSection>
			) : null}

			{benefits.length ? (
				<DetailSection title='Преимущества'>
					<ul className='grid gap-2 sm:grid-cols-2'>
						{benefits.map(benefit => (
							<li key={benefit} className='text-foreground/85'>
								{benefit}
							</li>
						))}
					</ul>
				</DetailSection>
			) : null}

			{skills.length > 0 && (
				<div className='flex flex-wrap gap-2'>
					{skills.map(skill => (
						<Badge key={skill.id} variant='outline'>
							{skill.name}
						</Badge>
					))}
				</div>
			)}
		</Card>
	)
}
