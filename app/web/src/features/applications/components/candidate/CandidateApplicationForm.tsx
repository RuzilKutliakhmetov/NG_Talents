import { normalizeApiError } from '@/api/api-error'
import { Button, buttonVariants } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { Textarea } from '@/components/ui/Textarea'
import { APPLICATION_STATUS_LABELS } from '@/constants/applications.constants'
import { type Application } from '@/types/applications.interface'
import { selectApplicationResume } from '@features/applications/helpers'
import {
	useCandidateResumes,
	useCreateApplication,
	useVacancyApplication,
} from '@features/applications/hooks'
import { usePublicVacancy } from '@features/vacancies/hooks'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { ApplicationResumePicker } from './ApplicationResumePicker'
import { ApplicationVacancySummary } from './ApplicationVacancySummary'

export function CandidateApplicationForm({
	vacancyId,
	back,
}: {
	vacancyId: string
	back: string
}) {
	const [now] = useState(() => Date.now())
	const router = useRouter()
	const vacancyQuery = usePublicVacancy(vacancyId)
	const existingQuery = useVacancyApplication(vacancyId, true)
	const resumesQuery = useCandidateResumes(true)
	const createMutation = useCreateApplication()
	const submitting = useRef(false)
	const [duplicate, setDuplicate] = useState(false)
	const [coverLetter, setCoverLetter] = useState('')
	const [candidateComment, setCandidateComment] = useState('')
	const [resumeId, setResumeId] = useState<string | null>(null)
	const [submitError, setSubmitError] = useState<string | null>(null)
	const [createdStatus, setCreatedStatus] = useState<
		Application['status'] | null
	>(null)

	const existing = existingQuery.data?.items[0]
	const appliedStatus = existing?.status ?? createdStatus

	if (appliedStatus || duplicate) {
		return (
			<Card className='mt-6 p-5'>
				<h2 className='font-semibold'>Вы уже откликнулись</h2>
				{appliedStatus && (
					<p className='mt-1 text-sm text-muted-foreground'>
						Текущий статус:{' '}
						{APPLICATION_STATUS_LABELS[appliedStatus] ?? appliedStatus}.
					</p>
				)}
				<Link
					href={
						existing
							? '/candidate/applications/' + existing.id
							: '/candidate/applications'
					}
					className={buttonVariants({ variant: 'outline' })}
				>
					Перейти к моим откликам
				</Link>
			</Card>
		)
	}

	if (
		existingQuery.isPending ||
		vacancyQuery.isPending ||
		resumesQuery.isPending
	)
		return <Skeleton className='mt-6 h-96 rounded-2xl' />
	const vacancy = vacancyQuery.data
	if (
		!vacancy ||
		existingQuery.isError ||
		resumesQuery.isError ||
		vacancyQuery.isError
	) {
		return (
			<Card role='alert' className='mt-6 p-6'>
				{vacancyQuery.isError
					? 'Вакансия недоступна или снята с публикации.'
					: 'Не удалось загрузить данные отклика.'}
				<Button
					variant='outline'
					onClick={() =>
						void Promise.all([
							vacancyQuery.refetch(),
							existingQuery.refetch(),
							resumesQuery.refetch(),
						])
					}
				>
					Повторить
				</Button>
			</Card>
		)
	}
	if (
		vacancy.closedAt ||
		(vacancy.expiresAt && Date.parse(vacancy.expiresAt) <= now)
	)
		return (
			<p role='status' className='mt-6'>
				Приём откликов завершён.
			</p>
		)

	const selection = selectApplicationResume(resumesQuery.data, resumeId)
	const { selected, unavailable } = selection
	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault()
		if (unavailable || submitting.current || createMutation.isPending) return
		if (coverLetter.length > 2000 || candidateComment.length > 1000) {
			setSubmitError('Проверьте допустимую длину введённых полей.')
			return
		}

		submitting.current = true
		setSubmitError(null)
		try {
			const result = await createMutation.mutateAsync({
				vacancyId,
				...(selected ? { resumeId: selected.id } : {}),
				...(coverLetter.trim() ? { coverLetter: coverLetter.trim() } : {}),
				...(candidateComment.trim()
					? { candidateComment: candidateComment.trim() }
					: {}),
			})
			setCreatedStatus(result.status)
			router.replace('/candidate/applications/' + result.id)
			toast.success(
				`Отклик отправлен. Статус: ${APPLICATION_STATUS_LABELS[result.status]}.`,
			)
		} catch (error) {
			const apiError = normalizeApiError(error)
			if (apiError.code === 'APPLICATION_ALREADY_EXISTS') {
				setDuplicate(true)
				return
			}
			submitting.current = false
			setSubmitError(apiError.message)
		}
	}

	return (
		<>
			<p className='mt-2 mb-6 text-muted-foreground'>
				Проверьте, какое резюме увидит работодатель, и добавьте письмо по
				желанию.
			</p>
			<div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20.5rem]'>
				<Card className='min-w-0 rounded-2xl border p-5 shadow-none sm:p-7'>
					<form onSubmit={submit}>
						<fieldset
							disabled={createMutation.isPending}
							className='grid min-w-0 gap-5'
						>
							<ApplicationResumePicker
								selection={selection}
								setResumeId={setResumeId}
							/>
							<div className='border-t pt-5'>
								<label htmlFor='letter' className='text-xl font-bold'>
									2. Сопроводительное письмо
								</label>
								<p className='my-2 text-sm text-muted-foreground'>
									Необязательно. Расскажите, чем ваш опыт подходит для этой
									работы.
								</p>
								<Textarea
									id='letter'
									className='min-h-36'
									maxLength={2000}
									value={coverLetter}
									onChange={e => setCoverLetter(e.target.value)}
									placeholder='Здравствуйте! Меня заинтересовала ваша вакансия…'
								/>
								<p className='mt-1 text-right text-xs text-muted-foreground'>
									{coverLetter.length} / 2000
								</p>
							</div>
							<details>
								<summary className='cursor-pointer text-sm font-medium'>
									Дополнительная информация
								</summary>
								<Textarea
									className='mt-2'
									aria-label='Комментарий'
									value={candidateComment}
									maxLength={1000}
									onChange={e => setCandidateComment(e.target.value)}
								/>
								<p className='text-right text-xs'>
									{candidateComment.length} / 1000
								</p>
							</details>
							{submitError && (
								<p role='alert' className='text-destructive'>
									{submitError}
								</p>
							)}
							<div className='flex flex-wrap gap-3'>
								<Button
									type='submit'
									disabled={unavailable || createMutation.isPending}
								>
									{createMutation.isPending
										? 'Отправляем…'
										: 'Отправить отклик'}
								</Button>
								{!createMutation.isPending && (
									<Link
										href={back}
										className={buttonVariants({ variant: 'outline' })}
									>
										Отмена
									</Link>
								)}
							</div>
						</fieldset>
					</form>
				</Card>
				<ApplicationVacancySummary vacancy={vacancy} />
			</div>
		</>
	)
}
