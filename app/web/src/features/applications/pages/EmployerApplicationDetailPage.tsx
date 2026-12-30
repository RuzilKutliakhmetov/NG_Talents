'use client'

import { normalizeApiError } from '@/api/api-error'
import { applicationsService } from '@/api/services/applications.service'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonVariants } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { APPLICATION_STATUS_LABELS } from '@/constants/applications.constants'
import { type EmployerStatus } from '@/types/applications.interface'
import {
	InternalCommentEditor,
	ResumeSnapshot,
} from '@features/applications/components/employer'
import {
	ApplicationHistory,
	ApplicationInfo,
	ApplicationText,
} from '@features/applications/components/shared'
import {
	useEmployerApplication,
	useEmployerApplicationHistory,
	useEmployerApplicationResume,
	useMarkEmployerApplicationViewed,
	useUpdateEmployerApplicationComment,
	useUpdateEmployerApplicationStatus,
} from '@features/applications/hooks'
import { authStore } from '@features/auth/store'
import { formatApiError } from '@features/employer/helpers'
import { useEmployerId } from '@features/employer/hooks'
import { formatPublishedDate } from '@features/vacancies/helpers'
import { cn } from 'cn'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useShallow } from 'zustand/react/shallow'

export function EmployerApplicationDetailPage({
	applicationId,
}: {
	applicationId: string
}) {
	const userId = authStore(useShallow(state => state.user?.id))
	const employerId = useEmployerId(userId)
	const applicationQuery = useEmployerApplication(employerId, applicationId)
	const historyQuery = useEmployerApplicationHistory(
		employerId ?? '',
		applicationId,
	)
	const resumeQuery = useEmployerApplicationResume(
		employerId ?? '',
		applicationId,
	)
	const markViewedMutation = useMarkEmployerApplicationViewed(
		employerId ?? '',
		applicationId,
	)
	const statusMutation = useUpdateEmployerApplicationStatus(
		employerId ?? '',
		applicationId,
	)
	const commentMutation = useUpdateEmployerApplicationComment(
		employerId ?? '',
		applicationId,
	)
	const [nextStatus, setNextStatus] = useState<EmployerStatus | ''>('')
	const [comment, setComment] = useState('')
	const [actionError, setActionError] = useState<string | null>(null)
	useEffect(() => {
		if (
			!resumeQuery.data ||
			!employerId ||
			document.visibilityState !== 'visible'
		)
			return
		void applicationsService
			.recordResumeView(employerId, applicationId)
			.catch(() => undefined)
	}, [resumeQuery.data, employerId, applicationId])

	if (!employerId) {
		return (
			<main className='mx-auto w-full max-w-340 flex-1 px-4 py-8 sm:px-6'>
				<Card className='rounded-2xl border p-6 shadow-none' role='alert'>
					Подключите компанию, чтобы открыть её отклик.
				</Card>
			</main>
		)
	}

	if (applicationQuery.isPending) {
		return (
			<main className='mx-auto w-full max-w-340 flex-1 space-y-4 px-4 py-8 sm:px-6'>
				<Skeleton className='h-56 rounded-2xl' />
				<Skeleton className='h-64 rounded-2xl' />
			</main>
		)
	}

	if (applicationQuery.isError) {
		return (
			<main className='mx-auto w-full max-w-340 flex-1 px-4 py-8 sm:px-6'>
				<Card className='rounded-2xl border p-6 shadow-none' role='alert'>
					<h1 className='text-xl font-semibold'>Не удалось загрузить отклик</h1>
					<p className='mt-2 text-sm text-muted-foreground'>
						{formatApiError(applicationQuery.error)}
					</p>
					<Button
						className='mt-4'
						variant='outline'
						onClick={() => void applicationQuery.refetch()}
					>
						Повторить
					</Button>
				</Card>
			</main>
		)
	}

	const application = applicationQuery.data
	const allowedStatuses = application.allowedStatuses ?? []
	const selectedStatus =
		nextStatus && allowedStatuses.includes(nextStatus) ? nextStatus : ''
	const isWorking =
		markViewedMutation.isPending ||
		statusMutation.isPending ||
		commentMutation.isPending

	const markViewed = async () => {
		setActionError(null)
		try {
			const updated = await markViewedMutation.mutateAsync()
			if (updated.status === 'VIEWED') {
				toast.success('Отклик отмечен просмотренным.')
			} else {
				toast.info(
					`Статус уже изменён: ${APPLICATION_STATUS_LABELS[updated.status]}.`,
				)
			}
		} catch (error) {
			setActionError(normalizeApiError(error).message)
		}
	}

	const updateStatus = async () => {
		if (!selectedStatus) return
		if (
			['HIRED', 'REJECTED'].includes(selectedStatus) &&
			!window.confirm(
				`Изменить статус отклика на «${APPLICATION_STATUS_LABELS[selectedStatus]}»?`,
			)
		) {
			return
		}
		setActionError(null)
		try {
			const updated = await statusMutation.mutateAsync({
				status: selectedStatus,
				...(comment.trim() ? { comment: comment.trim() } : {}),
			})
			setNextStatus('')
			setComment('')
			toast.success(
				`Статус изменён: ${APPLICATION_STATUS_LABELS[updated.status]}.`,
			)
		} catch (error) {
			setActionError(normalizeApiError(error).message)
		}
	}

	return (
		<main className='mx-auto w-full max-w-340 flex-1 space-y-5 px-4 py-8 sm:px-6'>
			<Link
				href='/employer/applications'
				className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
			>
				К откликам
			</Link>
			<Card className='p-5 sm:p-6'>
				<div className='flex flex-wrap items-start justify-between gap-3'>
					<div>
						<h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
							{application.candidate.firstName} {application.candidate.lastName}
						</h1>
						<p className='mt-1 text-muted-foreground'>
							{application.candidate.email ?? 'Контакт скрыт'}
						</p>
						<p className='mt-3 text-sm'>
							Вакансия: {application.vacancy.title}
						</p>
					</div>
					<Badge variant='secondary'>
						{APPLICATION_STATUS_LABELS[application.status]}
					</Badge>
				</div>
				<dl className='mt-5 grid gap-4 sm:grid-cols-2'>
					<ApplicationInfo
						label='Дата отклика'
						value={formatPublishedDate(application.appliedAt) ?? '—'}
					/>
					<ApplicationInfo
						label='Последнее обновление'
						value={formatPublishedDate(application.updatedAt) ?? '—'}
					/>
					<ApplicationInfo
						label='Просмотрен'
						value={formatPublishedDate(application.viewedAt) ?? 'Не отмечен'}
					/>
				</dl>
				<ApplicationText
					title='Сопроводительное письмо'
					text={application.coverLetter}
				/>
				<ApplicationText
					title='Дополнительная информация'
					text={application.candidateComment}
				/>
				<InternalCommentEditor
					key={application.id}
					savedComment={application.employerComment}
					disabled={commentMutation.isPending}
					onSave={async value => {
						await commentMutation.mutateAsync(value)
						toast.success(
							value === ''
								? 'Комментарий удалён.'
								: 'Внутренний комментарий сохранён.',
						)
					}}
				/>
				{application.resume ? (
					<p className='mt-4 text-sm'>
						Профессия в резюме:{' '}
						<strong>
							{application.resume.desiredPosition || 'Не указана'}
						</strong>
					</p>
				) : (
					<p className='mt-4 text-sm text-muted-foreground'>
						К отклику резюме не прикреплено.
					</p>
				)}
			</Card>

			{application.resume ? (
				<Card className='p-5 sm:p-6'>
					<h2 className='text-lg font-semibold'>Резюме кандидата</h2>
					{resumeQuery.isPending ? (
						<Skeleton className='mt-4 h-32 rounded-xl' />
					) : resumeQuery.isError ? (
						<p role='alert' className='mt-3 text-sm text-destructive'>
							{normalizeApiError(resumeQuery.error).message}
						</p>
					) : (
						<ResumeSnapshot snapshot={resumeQuery.data.resumeSnapshot} />
					)}
				</Card>
			) : null}

			<Card className='p-5 sm:p-6'>
				<h2 className='text-lg font-semibold'>Рассмотрение</h2>
				<div className='mt-4 flex flex-wrap gap-3'>
					{application.status === 'NEW' &&
					allowedStatuses.includes('VIEWED') ? (
						<Button
							variant='outline'
							disabled={isWorking}
							onClick={() => void markViewed()}
						>
							{markViewedMutation.isPending
								? 'Обновляем...'
								: 'Отметить просмотренным'}
						</Button>
					) : null}
				</div>
				{allowedStatuses.length ? (
					<div className='mt-5 grid gap-3 sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_auto]'>
						<label className='space-y-2 text-sm'>
							<span className='font-medium'>Следующий статус</span>
							<select
								className='h-10 w-full rounded-md border border-input bg-background px-3'
								value={selectedStatus}
								onChange={event => {
									const status = allowedStatuses.find(
										candidateStatus => candidateStatus === event.target.value,
									)
									setNextStatus(status ?? '')
								}}
							>
								<option value=''>Выберите действие</option>
								{allowedStatuses.map(status => (
									<option key={status} value={status}>
										{APPLICATION_STATUS_LABELS[status]}
									</option>
								))}
							</select>
						</label>
						<label className='space-y-2 text-sm'>
							<span className='font-medium'>
								Комментарий к изменению (необязательно)
							</span>
							<input
								className='h-10 w-full rounded-md border border-input bg-background px-3'
								value={comment}
								maxLength={1000}
								onChange={event => setComment(event.target.value)}
								disabled={isWorking}
							/>
						</label>
						<Button
							className='self-end'
							disabled={!selectedStatus || isWorking}
							onClick={() => void updateStatus()}
						>
							{statusMutation.isPending ? 'Сохраняем...' : 'Изменить статус'}
						</Button>
					</div>
				) : (
					<p className='mt-3 text-sm text-muted-foreground'>
						Для текущего статуса нет дальнейших разрешённых переходов.
					</p>
				)}
				{actionError ? (
					<p className='mt-3 text-sm text-destructive' role='alert'>
						{actionError}
					</p>
				) : null}
			</Card>

			<Card className='p-5 sm:p-6'>
				<h2 className='text-lg font-semibold'>История статусов</h2>
				{historyQuery.isPending ? (
					<Skeleton className='mt-4 h-24 rounded-xl' />
				) : historyQuery.isError ? (
					<p className='mt-3 text-sm text-destructive' role='alert'>
						{formatApiError(historyQuery.error)}
					</p>
				) : historyQuery.data.length ? (
					<ApplicationHistory entries={historyQuery.data} />
				) : (
					<p className='mt-3 text-sm text-muted-foreground'>
						История пока пуста.
					</p>
				)}
			</Card>
		</main>
	)
}
