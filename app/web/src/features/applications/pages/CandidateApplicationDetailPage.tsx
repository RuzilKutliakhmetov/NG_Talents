'use client'

import { Badge } from '@/components/ui/Badge'
import { Button, buttonVariants } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { APPLICATION_STATUS_LABELS } from '@/constants/applications.constants'
import {
	ApplicationHistory,
	ApplicationInfo,
	ApplicationText,
} from '@features/applications/components/shared'
import { formatApplicationDate } from '@features/applications/helpers'
import {
	useCandidateApplication,
	useCandidateApplicationHistory,
} from '@features/applications/hooks'
import { formatApiError } from '@features/employer/helpers'
import { cn } from 'cn'
import Link from 'next/link'

export function CandidateApplicationDetailPage({ id }: { id: string }) {
	const applicationQuery = useCandidateApplication(id)
	const historyQuery = useCandidateApplicationHistory(id)

	if (applicationQuery.isPending) {
		return (
			<main className='mx-auto w-full max-w-340 flex-1 space-y-4 px-4 py-8 sm:px-6'>
				<Skeleton className='h-48 rounded-2xl' />
				<Skeleton className='h-72 rounded-2xl' />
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

	return (
		<main className='mx-auto w-full max-w-340 flex-1 space-y-5 px-4 py-8 sm:px-6'>
			<Link
				href='/candidate/applications'
				className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
			>
				К моим откликам
			</Link>
			<Card className='p-5 sm:p-6'>
				<div className='flex flex-wrap items-start justify-between gap-3'>
					<div>
						<h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
							{application.vacancy.title}
						</h1>
						<p className='mt-1 text-sm text-muted-foreground'>
							Данные о работодателе не предоставляются в этом ответе API.
						</p>
					</div>
					<Badge variant='secondary'>
						{APPLICATION_STATUS_LABELS[application.status]}
					</Badge>
				</div>
				<dl className='mt-5 grid gap-4 sm:grid-cols-2'>
					<ApplicationInfo
						label='Дата отклика'
						value={formatApplicationDate(application.appliedAt)}
					/>
					<ApplicationInfo
						label='Последнее обновление'
						value={formatApplicationDate(application.updatedAt)}
					/>
					<ApplicationInfo
						label='Профессия'
						value={application.resume?.desiredPosition ?? 'Не указана'}
					/>
					<ApplicationInfo label='Отклик ID' value={application.id} />
					{(() => {
						const snapshot = application.resumeSnapshot
						const salary =
							typeof snapshot?.desiredSalary === 'number'
								? snapshot.desiredSalary
								: typeof snapshot?.desiredSalaryMin === 'number'
									? snapshot.desiredSalaryMin
									: typeof snapshot?.desiredSalaryMax === 'number'
										? snapshot.desiredSalaryMax
										: null
						return salary ? (
							<ApplicationInfo
								label='Желаемая зарплата'
								value={`${salary.toLocaleString('ru-RU')} ₽`}
							/>
						) : null
					})()}
				</dl>
				<ApplicationText
					title='Сопроводительное письмо'
					text={application.coverLetter}
				/>
				<ApplicationText
					title='Дополнительная информация'
					text={application.candidateComment}
				/>
				{application.vacancy.status === 'PUBLISHED' ? (
					<Link
						href={`/vacancies/${encodeURIComponent(application.vacancyId)}`}
						className={cn(buttonVariants({ variant: 'outline' }), 'mt-5')}
					>
						Открыть вакансию
					</Link>
				) : (
					<p className='mt-5 text-sm text-muted-foreground'>
						Вакансия больше не опубликована. Сведения об отклике доступны здесь.
					</p>
				)}
			</Card>

			<Card className='p-5 sm:p-6'>
				<h2 className='text-lg font-semibold'>История статусов</h2>
				{historyQuery.isPending ? (
					<Skeleton className='mt-4 h-24 rounded-xl' />
				) : historyQuery.isError ? (
					<div className='mt-4' role='alert'>
						<p className='text-sm text-muted-foreground'>
							{formatApiError(historyQuery.error)}
						</p>
						<Button
							className='mt-3'
							variant='outline'
							size='sm'
							onClick={() => void historyQuery.refetch()}
						>
							Повторить
						</Button>
					</div>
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
