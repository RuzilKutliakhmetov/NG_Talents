import {
	type CandidateCertification,
	type CandidateEducation,
	type CandidateExperience,
	type CandidateProfileLanguage,
	type CandidateProfilePortfolioLink,
} from '@/types/candidate.interface'
import { type Dispatch, type SetStateAction } from 'react'
import { CertificationSection } from './CertificationSection'
import { EducationSection } from './EducationSection'
import { ExperienceSection } from './ExperienceSection'
import { LanguageSection } from './LanguageSection'
import { PortfolioSection } from './PortfolioSection'

export function CandidateProfileSections({
	experiences,
	setExperiences,
	educations,
	setEducations,
	certifications,
	setCertifications,
	languages,
	setLanguages,
	portfolioLinks,
	setPortfolioLinks,
}: {
	experiences: CandidateExperience[]
	setExperiences: Dispatch<SetStateAction<CandidateExperience[]>>
	educations: CandidateEducation[]
	setEducations: Dispatch<SetStateAction<CandidateEducation[]>>
	certifications: CandidateCertification[]
	setCertifications: Dispatch<SetStateAction<CandidateCertification[]>>
	languages: CandidateProfileLanguage[]
	setLanguages: Dispatch<SetStateAction<CandidateProfileLanguage[]>>
	portfolioLinks: CandidateProfilePortfolioLink[]
	setPortfolioLinks: Dispatch<SetStateAction<CandidateProfilePortfolioLink[]>>
}) {
	return (
		<div className='space-y-5'>
			<ExperienceSection items={experiences} setItems={setExperiences} />
			<EducationSection items={educations} setItems={setEducations} />
			<CertificationSection
				items={certifications}
				setItems={setCertifications}
			/>
			<LanguageSection items={languages} setItems={setLanguages} />
			<PortfolioSection items={portfolioLinks} setItems={setPortfolioLinks} />
		</div>
	)
}
