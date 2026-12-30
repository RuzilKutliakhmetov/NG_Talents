import { Card } from '@/components/ui/Card'
import {
	type CandidateProfile,
	type ResumeSkill,
	type StructuredResume,
} from '@/types/candidate.interface'
import type { resumeFormValues } from '@features/candidate/helpers'
import {
	getEmploymentLabel,
	getWorkFormatLabel,
} from '@features/vacancies/helpers'
import { ResumeProfileSections } from './ResumeProfileSections'

interface ResumePreviewProps {
	values: ReturnType<typeof resumeFormValues>
	source: CandidateProfile | StructuredResume
	fullName?: string
	contacts?: string
	skills: ResumeSkill[]
}

export function ResumePreview({
	values,
	source,
	fullName,
	contacts,
	skills,
}: ResumePreviewProps) {
	const {
		desiredPosition,
		specialization,
		city,
		desiredSalary,
		employmentType,
		workFormat,
		workSchedule,
		summary,
	} = values
	return (
		<div className='mx-auto max-w-4xl space-y-5 wrap-anywhere'>
			<Card className='gap-3 p-6'>
				<h2 className='text-2xl font-bold'>
					{desiredPosition || 'Должность не указана'}
				</h2>
				{fullName && <strong>{fullName}</strong>}
				{contacts && <p>{contacts}</p>}
				<p>
					{[
						specialization,
						city,
						desiredSalary &&
							Number(desiredSalary).toLocaleString('ru-RU') + ' ₽',
						getEmploymentLabel(employmentType),
						getWorkFormatLabel(workFormat),
						workSchedule,
					]
						.filter(Boolean)
						.join(' · ')}
				</p>
				<p className='whitespace-pre-line'>{summary}</p>
				<div className='flex flex-wrap gap-2'>
					{skills.map(item => (
						<span className='rounded-md bg-muted px-3 py-1' key={item.id}>
							{item.name}
						</span>
					))}
				</div>
			</Card>
			<ResumeProfileSections source={source} preview />
		</div>
	)
}
