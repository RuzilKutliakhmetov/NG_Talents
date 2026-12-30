'use client'

import { getApiErrorStatus } from '@/api/api-error'
import { Button, buttonVariants } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { authStore } from '@features/auth/store'
import { VacancyForm } from '@features/employer/components/editor'
import { EmployerPageContainer } from '@features/employer/components/shared'
import { EmployerFeedback } from '@features/employer/components/vacancies'
import {
	formatApiError,
	STATUS_LABELS,
	vacancyEditRestriction,
} from '@features/employer/helpers'
import { useEmployerId, useManagedVacancy } from '@features/employer/hooks'
import { VacancyDetails } from '@features/vacancies/components'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useShallow } from 'zustand/react/shallow'

interface VacancyEditorPageProps {
	vacancyId?: string
	preview?: boolean
}

export function VacancyEditorPage({
	vacancyId,
	preview,
}: VacancyEditorPageProps) {
	const router = useRouter()
	const userId = authStore(useShallow(state => state.user?.id))
	const employerId = useEmployerId(userId)
	const vacancyQuery = useManagedVacancy(employerId, vacancyId ?? '')

	const title = preview ? 'Просмотр вакансии' : 'Редактирование вакансии'
	if (!employerId) {
		return (
			<EmployerPageContainer title={vacancyId ? title : 'Новая вакансия'}>
				<Card className='p-6'>
					<h2 className='font-semibold'>Сначала подключите компанию</h2>
					<p className='mt-2 text-sm text-muted-foreground'>
						Чтобы создать вакансию, заполните данные организации.
					</p>
					<Button
						className='mt-4'
						onClick={() => router.push('/employer/company')}
					>
						Перейти к компании
					</Button>
				</Card>
			</EmployerPageContainer>
		)
	}

	if (!vacancyId) {
		return <VacancyForm key={employerId} employerId={employerId} />
	}

	if (vacancyQuery.isPending) {
		return (
			<EmployerPageContainer title={title}>
				<Skeleton className='h-175 rounded-2xl' />
			</EmployerPageContainer>
		)
	}

	if (vacancyQuery.isError) {
		const status = getApiErrorStatus(vacancyQuery.error)
		return (
			<EmployerPageContainer title={title}>
				<Card className='p-6' role='alert'>
					<h2 className='font-semibold'>
						{status === 404
							? 'Вакансия не найдена'
							: status === 403
								? 'Нет доступа к вакансии'
								: 'Не удалось загрузить вакансию'}
					</h2>
					<p className='mt-2 text-sm text-muted-foreground'>
						{formatApiError(vacancyQuery.error)}
					</p>
					{status !== 404 && status !== 403 ? (
						<Button
							className='mt-4'
							variant='outline'
							onClick={() => void vacancyQuery.refetch()}
						>
							Повторить
						</Button>
					) : null}
					<Link
						href='/employer/vacancies'
						className={`${buttonVariants({ variant: 'ghost' })} mt-4`}
					>
						К списку вакансий
					</Link>
				</Card>
			</EmployerPageContainer>
		)
	}

	const restriction = vacancyEditRestriction(vacancyQuery.data.status)
	if (preview || restriction) {
		const vacancy = vacancyQuery.data
		return (
			<VacancyDetails
				vacancy={vacancy}
				backHref='/employer/vacancies'
				management={
					<div className='space-y-3 border-t pt-4'>
						<div className='flex flex-wrap items-center gap-3'>
							<span className='rounded-lg bg-secondary px-3 py-2 text-sm font-medium text-primary'>
								{STATUS_LABELS[vacancy.status]}
							</span>
							{!restriction && (
								<Link
									className={buttonVariants()}
									href={'/employer/vacancies/' + vacancy.id + '/edit'}
								>
									Редактировать
								</Link>
							)}
						</div>
						{restriction && (
							<p className='text-sm text-muted-foreground'>{restriction}</p>
						)}
						<EmployerFeedback vacancy={vacancy} />
					</div>
				}
			/>
		)
	}

	return (
		<VacancyForm
			key={employerId + vacancyQuery.data.id}
			employerId={employerId}
			vacancy={vacancyQuery.data}
		/>
	)
}
