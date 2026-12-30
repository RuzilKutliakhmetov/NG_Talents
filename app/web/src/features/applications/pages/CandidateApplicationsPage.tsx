'use client'

import { Button, buttonVariants } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import {
	APPLICATION_STATUSES,
	APPLICATION_STATUS_LABELS,
} from '@/constants/applications.constants'
import { type CandidateApplicationQuery } from '@/types/applications.interface'
import {
	ApplicationTabs,
	CandidateApplicationCard,
} from '@features/applications/components/candidate'
import { useCandidateApplications } from '@features/applications/hooks'
import { formatApiError } from '@features/employer/helpers'
import { cn } from 'cn'
import Link from 'next/link'
import { useState } from 'react'

const INITIAL_QUERY: CandidateApplicationQuery = {
	page: 1,
	limit: 20,
	sort: 'appliedAt',
	direction: 'desc',
}

export function CandidateApplicationsPage({
	invitationsOnly = false,
}: { invitationsOnly?: boolean } = {}) {
	const [query, setQuery] = useState<CandidateApplicationQuery>({
		...INITIAL_QUERY,
		...(invitationsOnly ? { status: 'OFFER' as const } : {}),
	})
	const applicationsQuery = useCandidateApplications(query)

	return (
		<main className='mx-auto w-full max-w-340 flex-1 px-4 py-8 sm:px-6'>
			<ApplicationTabs active={invitationsOnly ? 'offers' : 'applications'} />
			<header className='mb-6 flex flex-wrap items-end justify-between gap-3'>
				<div>
					<h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
						{invitationsOnly ? 'Предложения работодателей' : 'Мои отклики'}
					</h1>
					<p className='mt-2 text-sm text-muted-foreground'>
						{invitationsOnly
							? 'Здесь собраны отклики, по которым вам предложили работу.'
							: 'Следите за этапами отбора и открывайте историю откликов.'}
					</p>
				</div>
				{!invitationsOnly && (
					<label className='flex items-center gap-2 text-sm'>
						Статус
						<select
							className='h-10 rounded-md border border-input bg-background px-3'
							value={query.status ?? ''}
							onChange={event => {
								const value = event.target.value
								const status = APPLICATION_STATUSES.find(
									candidateStatus => candidateStatus === value,
								)
								setQuery(current => ({
									...current,
									page: 1,
									status,
								}))
							}}
						>
							<option value=''>Все статусы</option>
							{APPLICATION_STATUSES.map(status => (
								<option key={status} value={status}>
									{APPLICATION_STATUS_LABELS[status]}
								</option>
							))}
						</select>
					</label>
				)}
			</header>

			{applicationsQuery.isPending ? (
				<div className='space-y-4'>
					{Array.from({ length: 4 }, (_, index) => (
						<Skeleton key={index} className='h-44 rounded-2xl' />
					))}
				</div>
			) : applicationsQuery.isError ? (
				<Card className='p-6' role='alert'>
					<h2 className='text-lg font-semibold'>
						Не удалось загрузить отклики
					</h2>
					<p className='mt-2 text-sm text-muted-foreground'>
						{formatApiError(applicationsQuery.error)}
					</p>
					<Button
						className='mt-4'
						variant='outline'
						onClick={() => void applicationsQuery.refetch()}
					>
						Повторить
					</Button>
				</Card>
			) : applicationsQuery.data.items.length === 0 ? (
				<Card className='p-8 text-center'>
					<h2 className='text-lg font-semibold'>
						{invitationsOnly ? 'Предложений пока нет' : 'Откликов пока нет'}
					</h2>
					<p className='mt-2 text-sm text-muted-foreground'>
						{invitationsOnly
							? 'Проверьте другие этапы в разделе откликов.'
							: 'Попробуйте изменить фильтр или выберите вакансию в каталоге.'}
					</p>
					<Link href='/vacancies' className={cn(buttonVariants(), 'mt-5')}>
						Перейти в каталог
					</Link>
				</Card>
			) : (
				<>
					<p className='mb-4 text-sm text-muted-foreground'>
						Всего: {applicationsQuery.data.pagination.total}
					</p>
					<div className='space-y-4'>
						{applicationsQuery.data.items.map(application => (
							<CandidateApplicationCard
								key={application.id}
								application={application}
							/>
						))}
					</div>
					{applicationsQuery.data.pagination.totalPages > 1 ? (
						<nav
							aria-label='Страницы моих откликов'
							className='mt-6 flex items-center justify-between border-t pt-4'
						>
							<p className='text-sm text-muted-foreground'>
								Страница {applicationsQuery.data.pagination.page} из{' '}
								{applicationsQuery.data.pagination.totalPages}
							</p>
							<div className='flex gap-2'>
								<Button
									variant='outline'
									size='sm'
									disabled={query.page <= 1}
									onClick={() =>
										setQuery(current => ({
											...current,
											page: current.page - 1,
										}))
									}
								>
									Назад
								</Button>
								<Button
									variant='outline'
									size='sm'
									disabled={
										query.page >= applicationsQuery.data.pagination.totalPages
									}
									onClick={() =>
										setQuery(current => ({
											...current,
											page: current.page + 1,
										}))
									}
								>
									Далее
								</Button>
							</div>
						</nav>
					) : null}
				</>
			)}
		</main>
	)
}
