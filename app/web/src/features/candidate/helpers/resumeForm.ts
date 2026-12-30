import {
	type CandidateProfile,
	type ResumeSkill,
	type StructuredResume,
	type StructuredResumeInput,
} from '@/types/candidate.interface'
import {
	type EmploymentType,
	type WorkFormat,
} from '@/types/vacancies.interface'

export function resumeFormValues(
	resume?: StructuredResume,
	profile?: CandidateProfile,
) {
	return {
		desiredPosition: resume?.desiredPosition ?? profile?.desiredPosition ?? '',
		specialization: resume?.specialization ?? profile?.specialization ?? '',
		summary: resume?.summary ?? profile?.about ?? '',
		desiredSalary: resume?.desiredSalary?.toString() ?? '',
		employmentType: (resume?.employmentType ??
			profile?.employmentType ??
			'') as EmploymentType | '',
		workFormat: (resume?.workFormat ?? profile?.workFormat ?? '') as
			| WorkFormat
			| '',
		workSchedule: resume?.workSchedule ?? profile?.preferredSchedule ?? '',
		city: resume?.city ?? profile?.city ?? '',
		isPublic: resume?.isPublic ?? true,
	}
}

export function resumeInput(
	values: ReturnType<typeof resumeFormValues>,
	skills: ResumeSkill[],
): StructuredResumeInput {
	return {
		...values,
		desiredSalary: values.desiredSalary ? Number(values.desiredSalary) : null,
		employmentType: values.employmentType || null,
		workFormat: values.workFormat || null,
		skills: skills.map(({ name, category, level }, sortOrder) => ({
			name,
			category,
			level,
			sortOrder,
		})),
	}
}

export function resumeSignature(
	values: ReturnType<typeof resumeFormValues>,
	skills: ResumeSkill[],
) {
	return JSON.stringify({
		...values,
		skills: skills.map(({ name, level, category }) => [name, level, category]),
	})
}
