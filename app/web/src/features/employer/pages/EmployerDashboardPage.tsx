'use client'

import { Button, buttonVariants } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { authStore } from '@features/auth/store'
import {
	ApplicationTrend,
	DashboardMetrics,
} from '@features/employer/components/dashboard'
import { STATUS_LABELS, formatApiError } from '@features/employer/helpers'
import { useEmployerDashboard, useEmployerId } from '@features/employer/hooks'
import Link from 'next/link'
import { useState } from 'react'

const link = 'font-medium text-primary hover:underline'

export function EmployerDashboardPage() {
	const userId = authStore(s => s.user?.id)
	const id = useEmployerId(userId)
	const [days, setDays] = useState(7)
	const { query, timeZone } = useEmployerDashboard(id, days)
	const data = query.data
	return (
		<main className='mx-auto w-full max-w-340 flex-1 space-y-6 px-4 py-8 sm:px-6'>
			<header className='flex flex-wrap items-end justify-between gap-4'>
				<div>
					<Link
						href='/employer/company'
						className='text-xs font-semibold tracking-wider text-primary uppercase'
					>
						Рабочее пространство / {data?.company || 'Компания'}
					</Link>
					<h1 className='mt-3 text-4xl font-bold tracking-tight'>
						Обзор найма
					</h1>
					<p className='mt-2 text-sm text-muted-foreground'>
						Вакансии, отклики и работа с кандидатами
					</p>
				</div>
				{id && (
					<select
						className='h-10 rounded-lg border bg-card px-3 text-sm'
						aria-label='Период отчёта'
						value={days}
						onChange={e => setDays(Number(e.target.value))}
					>
						{[7, 30, 90].map(n => (
							<option key={n} value={n}>
								Последние {n} дней
							</option>
						))}
					</select>
				)}
			</header>
			{!id ? (
				<Link href='/employer/company' className={buttonVariants()}>
					Подключить компанию
				</Link>
			) : query.isPending ? (
				<div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
					{[1, 2, 3, 4].map(i => (
						<Skeleton key={i} className='h-32' />
					))}
					<Skeleton className='col-span-full h-72' />
				</div>
			) : query.isError ? (
				<div role='alert' className='min-w-0 rounded-2xl border bg-card p-5'>
					{formatApiError(query.error)}{' '}
					<Button variant='outline' onClick={() => void query.refetch()}>
						Повторить
					</Button>
				</div>
			) : (
				data && (
					<>
						<DashboardMetrics data={data} timeZone={timeZone} />
						<div className='grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]'>
							<ApplicationTrend daily={data.daily} />
							<section className='min-w-0 rounded-2xl border bg-card p-5'>
								<h2 className='text-xl font-bold'>
									На этапе интервью · {data.interviewCount}
								</h2>
								<div className='my-4 divide-y'>
									{data.next.map(item => (
										<Link
											className='block py-3 text-sm hover:text-primary'
											key={item.id}
											href={'/employer/applications/' + item.id}
										>
											<strong>
												{item.candidate.firstName} {item.candidate.lastName}
											</strong>
											<p className='truncate text-muted-foreground'>
												{item.vacancy.title}
											</p>
										</Link>
									))}
									{!data.next.length && (
										<p className='text-sm text-muted-foreground'>
											{data.interviewCount
												? 'Профили скрыты'
												: 'Сейчас нет кандидатов на этом этапе.'}
										</p>
									)}
								</div>
								<Link
									className={link}
									href='/employer/applications?view=list&status=INTERVIEW'
								>
									Все кандидаты на интервью →
								</Link>
							</section>
						</div>
						<section className='min-w-0 rounded-2xl border bg-card p-5'>
							<div className='mb-4 flex flex-wrap justify-between gap-2'>
								<h2 className='text-xl font-bold'>Мои вакансии</h2>
								<Link className={link} href='/employer/vacancies'>
									Все вакансии →
								</Link>
							</div>
							{data.vacancies.length ? (
								<table className='w-full text-left text-sm'>
									<thead className='bg-muted text-xs text-muted-foreground max-md:sr-only'>
										<tr>
											{[
												'Вакансия',
												'Статус',
												'Отклики',
												'Новые',
												'Обновлено',
											].map(t => (
												<th className='p-3' key={t}>
													{t}
												</th>
											))}
										</tr>
									</thead>
									<tbody>
										{data.vacancies.map(v => {
											const url = '/employer/applications?vacancyId=' + v.id
											return (
												<tr
													key={v.id}
													className='border-b last:border-0 max-md:grid max-md:grid-cols-2 max-md:gap-2 max-md:py-4 md:*:p-3'
												>
													<td className='col-span-2 wrap-anywhere'>
														<Link className={link} href={url}>
															{v.title}
														</Link>
													</td>
													<td className='col-span-2'>
														<span
															className={
																'rounded-md px-2 py-1 text-xs ' +
																(v.status === 'PUBLISHED'
																	? 'bg-emerald-50 text-emerald-800'
																	: 'bg-muted')
															}
														>
															{STATUS_LABELS[v.status]}
														</span>
													</td>
													<td>
														<Link className={link} href={url + '&view=list'}>
															<span className='md:sr-only'>Отклики </span>
															{v.total}
														</Link>
													</td>
													<td>
														<Link
															className={link}
															href={url + '&view=list&status=NEW'}
														>
															<span className='md:sr-only'>Новые </span>
															{v.fresh}
														</Link>
													</td>
													<td className='col-span-2 text-muted-foreground'>
														{new Date(v.updatedAt).toLocaleDateString('ru-RU')}
													</td>
												</tr>
											)
										})}
									</tbody>
								</table>
							) : (
								<Link
									href='/employer/vacancies/new'
									className={buttonVariants()}
								>
									Создать первую вакансию
								</Link>
							)}
						</section>
					</>
				)
			)}
		</main>
	)
}
