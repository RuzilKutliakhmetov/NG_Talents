import { type CandidateResumeSummary } from '@/types/candidate.interface'

export function selectApplicationResume(
	resumes: CandidateResumeSummary[],
	resumeId: string | null,
) {
	const published = resumes.filter(r => r.status === 'PUBLISHED')
	const selected =
		resumeId === null
			? (published.find(r => r.isPrimary) ?? published[0])
			: published.find(r => r.id === resumeId)
	const unavailable = Boolean(resumeId && !selected)
	return { published, selected, unavailable, hasResumes: resumes.length > 0 }
}
