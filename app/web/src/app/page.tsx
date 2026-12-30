'use client'

import { vacanciesService } from '@/api/services/vacancies.service'
import { Button, buttonVariants } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { queryKeys } from '@/config/query-cache.config'
import { authStore, roleRouteMap } from '@features/auth/store'
import { formatSalary, getWorkFormatLabel } from '@features/vacancies/helpers'
import type { Job } from '@/types/vacancies.interface'
import { useQuery } from '@tanstack/react-query'
import {
	ArrowRight,
	BriefcaseBusiness,
	Clock,
	FolderKanban,
	MapPin,
	Search,
	Truck,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

const collections = [
	[
		'PERMANENT',
		'Постоянная работа',
		BriefcaseBusiness,
		'bg-blue-50 text-blue-700',
	],
	['SHIFT', 'Вахтовый метод', Truck, 'bg-emerald-50 text-primary'],
	['PROJECT', 'Проектная работа', FolderKanban, 'bg-emerald-50 text-success'],
	['PART_TIME', 'Частичная занятость', Clock, 'bg-orange-50 text-warning'],
] as const

function JobLink({ job }: { job: Job }) {
	const name = job.employer.shortName || job.employer.legalName
	return (
		<Link
			href={'/vacancies/' + job.id}
			className='grid content-start gap-3 rounded-2xl border bg-card p-6 text-card-foreground transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring'
		>
			<span className='flex items-center gap-3 text-sm text-muted-foreground'>
				<span
					aria-hidden
					className='grid size-9 shrink-0 place-items-center rounded-xl bg-secondary font-bold text-primary'
				>
					{name[0]}
				</span>
				<span className='truncate'>{name}</span>
			</span>
			<strong className='text-xl wrap-anywhere'>{job.title}</strong>
			<span className='font-semibold'>
				{formatSalary(job.salaryMin, job.salaryMax, job.currency)}
			</span>
			<span className='text-sm text-muted-foreground'>
				{[job.locationCity, getWorkFormatLabel(job.workFormat)]
					.filter(Boolean)
					.join(' · ')}
			</span>
		</Link>
	)
}

export default function Home() {
	const router = useRouter()
	const role = authStore(s =>
		s.status === 'authenticated' ? s.user?.role : undefined,
	)
	useEffect(() => {
		if (role) router.replace(roleRouteMap[role])
	}, [role, router])

	const feed = useQuery({
		queryKey: queryKeys.vacancies.highlights(),
		queryFn: async () => vacanciesService.getHighlights(),
		enabled: !role,
		staleTime: 0,
	})
	if (role)
		return (
			<p role='status' className='p-8'>
				Открываем кабинет…
			</p>
		)
	const jobs = feed.data?.items ?? []
	return (
		<div data-workspace='candidate' className='bg-background text-foreground'>
			<main className='mx-auto max-w-340 space-y-12 px-4 py-8 sm:px-6 lg:space-y-16'>
				<section className='relative isolate grid items-center gap-8 overflow-hidden rounded-3xl bg-linear-to-br from-[#092c24] to-[#095e43] p-6 text-white sm:p-12 lg:grid-cols-[2.4fr_1fr]'>
					<div
						aria-hidden
						className='absolute -top-20 right-0 -z-10 size-120 rounded-full border border-emerald-300/20 bg-radial from-emerald-500/20 to-transparent ring-48 ring-white/3 outline-1 outline-offset-80 outline-white/10'
					/>
					<div>
						<p className='text-xs font-semibold tracking-widest text-emerald-200 uppercase'>
							Платформа для карьеры и найма
						</p>
						<h1 className='my-5 text-4xl leading-tight font-bold tracking-tight sm:text-5xl lg:text-[4rem]'>
							Работа, в которой
							<br />
							есть будущее
						</h1>
						<p className='max-w-sm text-white/85'>
							Найдите команду, в которой хочется расти. Или тех, кто поможет
							вашей компании развиваться.
						</p>
						<form
							action='/vacancies'
							role='search'
							className='mt-8 grid gap-2 rounded-2xl bg-white p-2 text-foreground md:grid-cols-[1fr_30%_auto]'
						>
							<label className='flex min-w-0 items-center gap-2 px-2'>
								<Search aria-hidden className='size-5 shrink-0' />
								<input
									name='title'
									aria-label='Должность'
									placeholder='Должность'
									className='h-10 min-w-0 flex-1'
								/>
							</label>
							<label className='flex min-w-0 items-center gap-2 px-2 md:border-l'>
								<MapPin aria-hidden className='size-5 shrink-0' />
								<input
									name='locationCity'
									aria-label='Город'
									placeholder='Любой город'
									className='h-10 min-w-0 flex-1'
								/>
							</label>
							<Button type='submit' size='lg'>
								Найти вакансии
							</Button>
						</form>
						<div className='mt-5 flex flex-wrap items-center gap-2 text-xs'>
							{['Инженер', 'Аналитик', 'Разработчик'].map(title => (
								<Link
									key={title}
									className='rounded-full bg-white/10 px-3 py-2 hover:bg-white/20'
									href={'/vacancies?title=' + encodeURIComponent(title)}
								>
									{title}
								</Link>
							))}
							<Link
								className='rounded-full bg-white/10 px-3 py-2 hover:bg-white/20'
								href='/vacancies?workFormat=REMOTE'
							>
								Удалённая работа
							</Link>
						</div>
					</div>
					{jobs[0] && (
						<div className='min-w-0'>
							<p className='mb-3 text-sm text-emerald-100'>
								Последняя публикация
							</p>
							<JobLink job={jobs[0]} />
						</div>
					)}
				</section>
				<section>
					<p className='text-xs font-bold tracking-wider text-primary uppercase'>
						01 / Занятость
					</p>
					<h2 className='mt-2 mb-6 text-3xl font-bold tracking-tight'>
						Выберите тип занятости
					</h2>
					<div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
						{collections.map(([key, title, Icon, color]) => (
							<Link
								key={key}
								href={'/vacancies?employmentType=' + key}
								className='grid gap-3 rounded-2xl border p-5 hover:border-primary'
							>
								<Icon
									aria-hidden
									className={'size-10 rounded-xl p-2.5 ' + color}
								/>
								<strong className='text-lg'>{title}</strong>
								<span className='text-sm text-muted-foreground'>
									{feed.data
										? 'Вакансий: ' + (feed.data.counts[key] ?? 0)
										: 'Перейти к поиску'}
								</span>
							</Link>
						))}
					</div>
				</section>
				<section>
					<p className='text-xs font-bold tracking-wider text-primary uppercase'>
						02 / Свежие вакансии
					</p>
					<div className='mt-2 mb-6 flex flex-wrap items-center justify-between gap-3'>
						<h2 className='text-3xl font-bold tracking-tight'>
							Команды, которые ищут вас
						</h2>
						<Link
							href='/vacancies'
							className='text-sm font-medium text-blue-700'
						>
							Все вакансии →
						</Link>
					</div>
					{feed.isPending ? (
						<Skeleton className='h-48' />
					) : feed.isError ? (
						<div role='alert'>
							Не удалось загрузить вакансии.{' '}
							<Button variant='outline' onClick={() => void feed.refetch()}>
								Повторить
							</Button>
						</div>
					) : jobs.length ? (
						<div className='grid gap-4 md:grid-cols-3'>
							{jobs.slice(jobs.length > 3 ? 1 : 0).map(job => (
								<JobLink key={job.id} job={job} />
							))}
						</div>
					) : (
						<p>Пока нет опубликованных вакансий.</p>
					)}
				</section>
				<section
					id='employers'
					className='flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-blue-50 p-8'
				>
					<div>
						<p className='text-xs font-bold tracking-wider text-blue-700 uppercase'>
							03 / Работодателям
						</p>
						<h2 className='my-2 text-2xl font-bold tracking-tight'>
							Соберите команду, с которой вырастете
						</h2>
						<p>Публикуйте вакансии и работайте с откликами в одном окне.</p>
					</div>
					<Link
						href='/login'
						className={buttonVariants({
							className: 'bg-blue-700 hover:bg-blue-800!',
						})}
					>
						Войти в кабинет <ArrowRight aria-hidden />
					</Link>
				</section>
			</main>
			<footer className='border-t py-6 text-center text-sm text-muted-foreground'>
				© NG Talents
			</footer>
		</div>
	)
}
