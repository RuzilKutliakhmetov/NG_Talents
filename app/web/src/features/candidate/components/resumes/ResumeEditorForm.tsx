import { Button } from '@/components/ui/Button'
import { authStore } from '@features/auth/store'
import {
	type CandidateProfile,
	type ResumeSkill,
	type StructuredResume,
	type StructuredResumeInput,
} from '@/types/candidate.interface'
import {
	resumeFormValues,
	resumeInput,
	resumeSignature,
} from '@features/candidate/helpers'
import { useUnsavedChanges } from '@features/candidate/hooks'
import Link from 'next/link'
import { FormEvent, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ResumeMainFields } from './ResumeMainFields'
import { ResumePreview } from './ResumePreview'
import { ResumeProfileSections } from './ResumeProfileSections'
import { ResumeSidebar } from './ResumeSidebar'
import { ResumeSkillsSection } from './ResumeSkillsSection'

export function ResumeEditorForm({
	account,
	resume,
	profile,
	saving,
	onSave,
}: {
	account: CandidateProfile
	resume?: StructuredResume
	profile?: CandidateProfile
	saving: boolean
	onSave: (input: StructuredResumeInput) => Promise<void>
}) {
	const [preview, setPreview] = useState(false)
	const user = authStore(state => state.user)
	const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ')
	const visible = account.isPublic && !account.hideFromEmployers
	const archived = resume?.status === 'ARCHIVED'
	const [values, setValues] = useState(() => resumeFormValues(resume, profile))
	const [skills, setSkills] = useState<ResumeSkill[]>(resume?.skills ?? [])
	const [skillDraft, setSkillDraft] = useState('')
	const initialValue = useMemo(
		() =>
			resumeSignature(resumeFormValues(resume, profile), resume?.skills ?? []),
		[resume, profile],
	)
	const dirty =
		Boolean(skillDraft.trim()) ||
		resumeSignature(values, skills) !== initialValue
	useUnsavedChanges(dirty)

	const { desiredSalary } = values
	const submit = (event: FormEvent) => {
		event.preventDefault()
		if (saving || archived) return
		if (skillDraft.trim()) {
			toast.error('Добавьте введённый навык или очистите поле.')
			return
		}
		if (
			desiredSalary &&
			(!Number.isSafeInteger(Number(desiredSalary)) ||
				Number(desiredSalary) < 1)
		) {
			toast.error('Укажите целую сумму зарплаты больше нуля.')
			return
		}
		void onSave(resumeInput(values, skills))
	}

	return (
		<main className='mx-auto w-full max-w-340 flex-1 space-y-6 px-4 py-8 sm:px-6'>
			<Link
				href='/candidate/resumes'
				onNavigate={event => {
					if (dirty && !window.confirm('Выйти без сохранения изменений?'))
						event.preventDefault()
				}}
				className='text-sm text-muted-foreground hover:text-primary'
			>
				← Мои резюме
			</Link>
			<header className='flex flex-wrap items-center justify-between gap-4'>
				<div>
					<h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
						{preview
							? 'Предпросмотр резюме'
							: resume
								? 'Моё резюме'
								: 'Новое резюме'}
					</h1>
					<p role='status' className='mt-2 text-sm text-muted-foreground'>
						{archived
							? 'Резюме в архиве. Для редактирования создайте копию.'
							: dirty
								? 'Есть несохранённые изменения'
								: 'Используйте резюме для откликов и управляйте его видимостью.'}
					</p>
				</div>
				<div className='flex flex-wrap gap-2'>
					<Button
						type='button'
						variant='outline'
						onClick={() => setPreview(!preview)}
					>
						{preview ? 'К редактору' : 'Предпросмотр'}
					</Button>
					{!preview && (
						<Button
							form='resume-main'
							type='submit'
							disabled={saving || archived}
						>
							{saving
								? 'Сохраняем…'
								: resume
									? 'Сохранить изменения'
									: 'Создать черновик'}
						</Button>
					)}
				</div>
			</header>
			{preview ? (
				<ResumePreview
					values={values}
					source={resume ?? account}
					fullName={visible ? fullName : undefined}
					contacts={
						visible && account.showContacts
							? [user?.email, user?.phone].filter(Boolean).join(' · ')
							: undefined
					}
					skills={skills}
				/>
			) : (
				<div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20.5rem]'>
					<div className='min-w-0 space-y-5'>
						<ResumeMainFields
							fullName={fullName}
							email={user?.email}
							values={values}
							setValues={setValues}
							disabled={archived || saving}
							onSubmit={submit}
						/>
						<fieldset
							id='skills'
							disabled={saving || archived}
							className='min-w-0'
						>
							<ResumeSkillsSection
								items={skills}
								setItems={setSkills}
								draft={skillDraft}
								setDraft={setSkillDraft}
							/>
						</fieldset>
						<ResumeProfileSections source={resume ?? account} />
					</div>
					<ResumeSidebar
						resume={resume}
						dirty={dirty}
						visible={visible}
						disabled={archived || saving}
						isPublic={values.isPublic}
						onVisibilityChange={isPublic =>
							setValues(prev => ({ ...prev, isPublic }))
						}
					/>
				</div>
			)}
		</main>
	)
}
