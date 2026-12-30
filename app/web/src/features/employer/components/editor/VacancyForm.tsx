'use client'

import { normalizeApiError } from '@/api/api-error'
import { employerService } from '@/api/services/employer.service'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { queryKeys } from '@/config/query-cache.config'
import {
	type ManagedVacancy,
	type VacancyFormInput,
	type VacancyFormOutput,
} from '@/types/employer.interface'
import { EmployerFeedback } from '@features/employer/components/vacancies'
import {
	emptyVacancyValues,
	toVacancyWriteInput,
	vacancyValues,
} from '@features/employer/helpers'
import {
	useCreateManagedVacancy,
	useUnsavedChanges,
	useUpdateManagedVacancy,
} from '@features/employer/hooks'
import { vacancyFormSchema } from '@features/employer/schemas'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { VacancyBasicFields } from './VacancyBasicFields'
import { VacancyBenefitFields } from './VacancyBenefitFields'
import { VacancyCompensationFields } from './VacancyCompensationFields'
import { VacancyPreview } from './VacancyPreview'
import { VacancyRequirementFields } from './VacancyRequirementFields'

interface VacancyFormProps {
	employerId: string
	vacancy?: ManagedVacancy
}

export function VacancyForm({ employerId, vacancy }: VacancyFormProps) {
	const router = useRouter()
	const createMutation = useCreateManagedVacancy(employerId)
	const updateMutation = useUpdateManagedVacancy(employerId, vacancy?.id ?? '')
	const form = useForm<VacancyFormInput, unknown, VacancyFormOutput>({
		resolver: zodResolver(vacancyFormSchema),
		defaultValues: vacancy ? vacancyValues(vacancy) : emptyVacancyValues(),
	})
	const {
		reset,
		handleSubmit,
		formState: { isDirty, isSubmitting },
	} = form
	const mutation = vacancy ? updateMutation : createMutation
	const [reply, setReply] = useState('')
	useUnsavedChanges(isDirty || Boolean(reply.trim()))

	const client = useQueryClient()
	const locked = useRef(false)
	const review = useRef(false)
	const canSubmit =
		!vacancy || vacancy.status === 'DRAFT' || vacancy.status === 'REJECTED'
	const saveLabel =
		!vacancy || vacancy.status === 'DRAFT'
			? 'Сохранить черновик'
			: 'Сохранить изменения'
	const onSubmit = async (values: VacancyFormOutput) => {
		if (locked.current) return
		locked.current = true
		const send = review.current && canSubmit
		const input = toVacancyWriteInput(values)

		try {
			const saved = vacancy
				? await updateMutation.mutateAsync(input)
				: await createMutation.mutateAsync(input)
			reset(vacancyValues(saved))
			const editUrl = '/employer/vacancies/' + saved.id + '/edit'
			if (send) {
				try {
					const submitted = await employerService.transitionManagedVacancy(
						employerId,
						saved.id,
						'submit',
						vacancy?.status === 'REJECTED' ? reply : undefined,
					)
					client.setQueryData(
						queryKeys.employer.vacancy(employerId, saved.id),
						submitted,
					)
					await client.invalidateQueries({
						queryKey: queryKeys.employer.vacancyLists(employerId),
					})
					toast.success('Вакансия отправлена на модерацию.')
					router.replace('/employer/vacancies')
					return
				} catch (error) {
					toast.error(
						'Вакансия сохранена. Не удалось подтвердить отправку на модерацию. ' +
							normalizeApiError(error).message,
					)
				}
			} else
				toast.success(vacancy ? 'Изменения сохранены.' : 'Черновик создан.')
			if (!vacancy) router.replace(editUrl)
			else locked.current = false
		} catch (error) {
			locked.current = false
			toast.error(normalizeApiError(error).message)
		}
	}

	const pending = mutation.isPending || isSubmitting
	return (
		<main className='mx-auto w-full max-w-340 flex-1 px-4 py-8 sm:px-6'>
			<FormProvider {...form}>
				<form
					onSubmit={event => {
						review.current =
							(event.nativeEvent as SubmitEvent).submitter?.getAttribute(
								'value',
							) === 'review'
						void handleSubmit(onSubmit)(event)
					}}
				>
					<header className='mb-6 flex flex-wrap items-end justify-between gap-4'>
						<div>
							<p className='mb-3 text-xs font-semibold tracking-wider text-primary uppercase'>
								Вакансии / {vacancy ? 'Редактирование' : 'Черновик'}
							</p>
							<h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
								{vacancy ? 'Редактирование вакансии' : 'Новая вакансия'}
							</h1>
							<p className='mt-2 text-sm text-muted-foreground'>
								Заполните основные условия, чтобы кандидаты могли оценить
								предложение.
							</p>
						</div>
						<Button type='submit' variant='outline' disabled={pending}>
							{pending ? 'Сохраняем…' : saveLabel}
						</Button>
					</header>
					{vacancy && <EmployerFeedback vacancy={vacancy} />}
					<div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]'>
						<fieldset disabled={pending} className='min-w-0 space-y-5'>
							<VacancyBasicFields />
							<VacancyCompensationFields />
							<VacancyRequirementFields />

							<VacancyBenefitFields />

							<div className='flex flex-wrap items-center gap-3'>
								{vacancy?.status === 'REJECTED' && (
									<label className='w-full text-sm'>
										Ответ модератору при повторной отправке
										<Textarea
											maxLength={2000}
											value={reply}
											placeholder='Опишите, что изменилось'
											onChange={event => setReply(event.target.value)}
										/>
										<span className='text-xs text-muted-foreground'>
											{reply.length} / 2000 · Ответ сохранится при отправке на
											проверку
										</span>
									</label>
								)}
								{canSubmit && (
									<Button type='submit' value='review' disabled={pending}>
										{pending ? 'Сохраняем…' : 'Отправить на модерацию'}
									</Button>
								)}
								<Button type='submit' variant='outline' disabled={pending}>
									{saveLabel}
								</Button>
								<Button
									type='button'
									variant='outline'
									disabled={pending}
									onClick={() => {
										if (
											!isDirty ||
											window.confirm(
												'Есть несохранённые изменения. Покинуть страницу?',
											)
										) {
											router.push('/employer/vacancies')
										}
									}}
								>
									Отмена
								</Button>
							</div>
						</fieldset>
						<VacancyPreview />
					</div>
				</form>
			</FormProvider>
		</main>
	)
}
