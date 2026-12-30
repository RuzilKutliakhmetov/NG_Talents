import {
	type CandidateProfile,
	type CandidateProfileUpdateInput,
	type Sections,
} from '@/types/candidate.interface'
import {
	type EmploymentType,
	type WorkFormat,
} from '@/types/vacancies.interface'

export function profileValues(profile: CandidateProfile) {
	return {
		desiredPosition: profile.desiredPosition ?? '',
		city: profile.city ?? '',
		about: profile.about ?? '',
		employmentType: (profile.employmentType ?? '') as EmploymentType | '',
		workFormat: (profile.workFormat ?? '') as WorkFormat | '',
		readyToRelocate: profile.readyToRelocate,
		readyForTrips: profile.readyForTrips,
		isPublic: profile.isPublic,
		showContacts: profile.showContacts,
		hideFromEmployers: profile.hideFromEmployers,
	}
}

const technologies = (items: string[]) =>
	items.map(value => value.trim()).filter(Boolean)

// GET includes ownership and audit fields. Each supplied array replaces its whole section.
export function profilePatch(
	profile: CandidateProfile,
	values: ReturnType<typeof profileValues>,
	sections: Sections,
): CandidateProfileUpdateInput {
	const patch: CandidateProfileUpdateInput = {}
	const before = profileValues(profile)
	for (const key of Object.keys(before) as (keyof typeof before)[]) {
		if (before[key] !== values[key])
			Object.assign(patch, { [key]: values[key] === '' ? null : values[key] })
	}
	const changed = (key: keyof Sections) =>
		sections[key] !== profile[key] &&
		JSON.stringify(sections[key]) !== JSON.stringify(profile[key])
	if (changed('experiences'))
		patch.experiences = sections.experiences.map((item, sortOrder) => ({
			companyName: item.companyName.trim(),
			position: item.position.trim(),
			startDate: item.startDate,
			endDate: item.isCurrent ? null : item.endDate,
			isCurrent: item.isCurrent,
			description: item.description,
			achievements: item.achievements,
			technologies: technologies(item.technologies),
			sortOrder,
		}))
	if (changed('educations'))
		patch.educations = sections.educations.map((item, sortOrder) => ({
			institution: item.institution.trim(),
			faculty: item.faculty,
			specialization: item.specialization.trim(),
			degree: item.degree,
			startDate: item.startDate ?? '',
			endDate: item.isIncomplete ? null : item.endDate,
			isIncomplete: item.isIncomplete,
			description: item.description,
			sortOrder,
		}))
	if (changed('certifications'))
		patch.certifications = sections.certifications.map(item => ({
			type: item.type,
			name: item.name.trim(),
			number: item.number,
			issuer: item.issuer,
			issuedAt: item.issuedAt,
			expiresAt: item.expiresAt,
		}))
	if (changed('languages'))
		patch.languages = sections.languages.map((item, sortOrder) => ({
			name: item.name.trim(),
			level: item.level,
			sortOrder,
		}))
	if (changed('portfolioLinks'))
		patch.portfolioLinks = sections.portfolioLinks.map((item, sortOrder) => ({
			title: item.title.trim(),
			description: item.description,
			url: item.url.trim(),
			technologies: technologies(item.technologies),
			sortOrder,
		}))
	return patch
}
