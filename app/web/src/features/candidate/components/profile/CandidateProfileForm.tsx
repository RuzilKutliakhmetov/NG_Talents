import { normalizeApiError } from '@/api/api-error'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import {
	type CandidateCertification,
	type CandidateEducation,
	type CandidateExperience,
	type CandidateProfile,
	type CandidateProfileLanguage,
	type CandidateProfilePortfolioLink,
} from '@/types/candidate.interface'
import {
	profilePatch,
	profileValues,
	validateCandidateProfileSections,
} from '@features/candidate/helpers'
import {
	useSaveCandidateProfile,
	useUnsavedChanges,
} from '@features/candidate/hooks'
import { FormEvent, useState } from 'react'
import { toast } from 'sonner'
import { CandidateProfileSections } from './CandidateProfileSections'
import { ProfileCompletenessCard } from './ProfileCompletenessCard'
import { ProfilePersonalFields } from './ProfilePersonalFields'

export function CandidateProfileForm({
	profile,
}: {
	profile: CandidateProfile
}) {
	const save = useSaveCandidateProfile()
	const [values, setValues] = useState(() => profileValues(profile))
	const [experiences, setExperiences] = useState<CandidateExperience[]>(
		profile.experiences,
	)
	const [educations, setEducations] = useState<CandidateEducation[]>(
		profile.educations,
	)
	const [certifications, setCertifications] = useState<
		CandidateCertification[]
	>(profile.certifications)
	const [languages, setLanguages] = useState<CandidateProfileLanguage[]>(
		profile.languages,
	)
	const [portfolioLinks, setPortfolioLinks] = useState<
		CandidateProfilePortfolioLink[]
	>(profile.portfolioLinks)

	const patch = profilePatch(profile, values, {
		experiences,
		educations,
		certifications,
		languages,
		portfolioLinks,
	})
	const dirty = Object.keys(patch).length > 0

	useUnsavedChanges(dirty)

	const setValue = <K extends keyof typeof values>(
		key: K,
		value: (typeof values)[K],
	) => setValues(current => ({ ...current, [key]: value }))

	const submit = async (event: FormEvent) => {
		event.preventDefault()
		if (!dirty || save.isPending) return
		const validationError = validateCandidateProfileSections(patch)
		if (validationError) {
			toast.error(validationError)
			return
		}
		try {
			await save.mutateAsync(patch)
			toast.success('Профиль сохранён.')
		} catch (error) {
			toast.error(normalizeApiError(error).message)
		}
	}

	return (
		<main className='mx-auto w-full max-w-340 flex-1 px-4 py-8 sm:px-6'>
			<header className='mb-6 flex flex-wrap items-center justify-between gap-4'>
				<h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
					Мой профиль
				</h1>
				<Button
					type='submit'
					form='profile-form'
					disabled={!dirty || save.isPending}
				>
					Сохранить изменения
				</Button>
			</header>
			<div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20.5rem]'>
				<form id='profile-form' onSubmit={submit}>
					<fieldset disabled={save.isPending} className='min-w-0 space-y-5'>
						<ProfilePersonalFields
							dirty={dirty}
							values={values}
							setValue={setValue}
						/>
						<CandidateProfileSections
							experiences={experiences}
							setExperiences={setExperiences}
							educations={educations}
							setEducations={setEducations}
							certifications={certifications}
							setCertifications={setCertifications}
							languages={languages}
							setLanguages={setLanguages}
							portfolioLinks={portfolioLinks}
							setPortfolioLinks={setPortfolioLinks}
						/>
						<div className='flex justify-end'>
							<Button type='submit' disabled={!dirty || save.isPending}>
								{save.isPending ? 'Сохраняем…' : 'Сохранить профиль'}
							</Button>
						</div>
					</fieldset>
				</form>
				<aside className='order-first lg:sticky lg:top-5 lg:order-last'>
					<ProfileCompletenessCard />
					<Card className='p-5 text-sm'>
						Опыт работы, образование, языки, курсы и портфолио обновляются во
						всех электронных резюме. Уже отправленные отклики сохраняют прежние
						данные.
					</Card>
				</aside>
			</div>
		</main>
	)
}
