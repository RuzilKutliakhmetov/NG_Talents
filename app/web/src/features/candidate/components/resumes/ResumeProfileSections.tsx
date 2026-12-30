import {
	type CandidateProfile,
	type StructuredResume,
} from '@/types/candidate.interface'
import { formatResumePeriod } from '@features/candidate/helpers'
import Link from 'next/link'
import { ResumeProfileSection } from './ResumeProfileSection'

export function ResumeProfileSections({
	source,
	preview = false,
}: {
	preview?: boolean
	source: CandidateProfile | StructuredResume
}) {
	return (
		<section
			id='shared'
			aria-label='Данные из профиля'
			className='space-y-4 wrap-anywhere'
		>
			{!preview && (
				<>
					<div className='flex flex-wrap items-center justify-between gap-2'>
						<h2 className='text-lg font-semibold'>Данные из профиля</h2>
						<Link
							className='text-sm underline underline-offset-4'
							target='_blank'
							href='/candidate/profile'
						>
							Редактировать профиль
						</Link>
					</div>
					<p className='text-sm text-muted-foreground'>
						Изменения этих разделов в профиле появятся во всех электронных
						резюме и в новых откликах.
					</p>
				</>
			)}
			<ResumeProfileSection title='Опыт работы'>
				{source.experiences.map(item => (
					<article key={item.id} className='space-y-1 whitespace-pre-line'>
						<h3 className='font-medium'>
							{item.position} · {item.companyName}
						</h3>
						<p className='text-muted-foreground'>
							{formatResumePeriod(
								item.startDate,
								item.endDate,
								item.isCurrent ? 'по настоящее время' : undefined,
							)}
						</p>
						{item.description && <p>{item.description}</p>}
						{item.achievements && <p>{item.achievements}</p>}
						{item.technologies.length > 0 && (
							<p>{item.technologies.join(', ')}</p>
						)}
					</article>
				))}
			</ResumeProfileSection>
			<ResumeProfileSection title='Образование'>
				{source.educations.map(item => (
					<article key={item.id} className='space-y-1 whitespace-pre-line'>
						<h3 className='font-medium'>{item.institution}</h3>
						<p>
							{[item.faculty, item.specialization, item.degree]
								.filter(Boolean)
								.join(' · ')}
						</p>
						<p className='text-muted-foreground'>
							{formatResumePeriod(
								item.startDate,
								item.endDate,
								item.isIncomplete ? 'не завершено' : undefined,
							)}
						</p>
						{item.description && <p>{item.description}</p>}
					</article>
				))}
			</ResumeProfileSection>
			<ResumeProfileSection title='Иностранные языки'>
				{source.languages.map(item => (
					<p key={item.id}>
						{item.name} · {item.level === 'NATIVE' ? 'Родной' : item.level}
					</p>
				))}
			</ResumeProfileSection>
			<ResumeProfileSection title='Сертификаты и курсы'>
				{source.certifications.map(item => (
					<article key={item.id} className='space-y-1'>
						<h3 className='font-medium'>{item.name}</h3>
						{item.issuer && <p>{item.issuer}</p>}
						<p className='text-muted-foreground'>
							{formatResumePeriod(item.issuedAt, item.expiresAt)}
						</p>
					</article>
				))}
			</ResumeProfileSection>
			<ResumeProfileSection title='Портфолио'>
				{source.portfolioLinks.map(item => (
					<article key={item.id} className='space-y-1 whitespace-pre-line'>
						<h3 className='font-medium'>{item.title}</h3>
						<p>{item.url}</p>
						{item.description && <p>{item.description}</p>}
						{item.technologies.length > 0 && (
							<p>{item.technologies.join(', ')}</p>
						)}
					</article>
				))}
			</ResumeProfileSection>
		</section>
	)
}
