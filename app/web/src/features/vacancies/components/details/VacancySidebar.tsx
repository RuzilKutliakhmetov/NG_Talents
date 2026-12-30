import { candidateService } from '@/api/services/candidate.service'
import { employerService } from '@/api/services/employer.service'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { queryKeys } from '@/config/query-cache.config'
import { authStore } from '@features/auth/store'
import { type PublicVacancy } from '@/types/vacancies.interface'
import { useQuery } from '@tanstack/react-query'
import { CircleCheck } from 'lucide-react'
import Link from 'next/link'

export function VacancySidebar({ vacancy }: { vacancy: PublicVacancy }) {
	const employerName =
		vacancy.employer?.shortName?.trim() || vacancy.employer?.legalName?.trim()
	const user = authStore(state => state.user)
	const candidate = user?.role === 'CANDIDATE'
	const company = useQuery({
		queryKey: queryKeys.publicEmployer.detail(vacancy.employerId),
		queryFn: async () => employerService.getPublicCompany(vacancy.employerId),
		enabled: Boolean(vacancy.employerId),
		retry: false,
	})
	const match = useQuery({
		queryKey: queryKeys.candidate.match(user?.id, vacancy.id),
		queryFn: async () => candidateService.getMatch(vacancy.id),
		enabled: candidate,
		retry: false,
	})
	return (
		<aside className='grid min-w-0 gap-5 wrap-anywhere'>
			<Card className='gap-4 rounded-2xl border p-6 shadow-none'>
				<div className='flex items-center gap-3'>
					<span
						aria-hidden
						className='grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-xl font-bold text-primary'
					>
						{employerName?.[0] || '—'}
					</span>
					<h2 className='font-bold'>{employerName || 'Работодатель'}</h2>
				</div>
				{company.data?.description && (
					<p className='line-clamp-5 text-sm leading-6 text-muted-foreground'>
						{company.data.description}
					</p>
				)}
				{company.data && (
					<Link
						className='text-sm font-semibold text-blue-700 hover:underline dark:text-blue-300'
						href={'/employers/' + vacancy.employerId}
					>
						О компании · Вакансии ({company.data.vacanciesCount}) →
					</Link>
				)}
			</Card>
			{candidate && match.isLoading && (
				<Skeleton className='h-32 rounded-2xl' />
			)}
			{candidate && match.data && (
				<section className='space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-950'>
					<h2 className='flex items-center gap-2 text-lg font-bold text-success'>
						<CircleCheck aria-hidden className='size-5' />
						{match.data.score}% совпадения
					</h2>
					{match.data.reasons.length > 0 && (
						<p>{match.data.reasons.join(' · ')}</p>
					)}
					{match.data.missing.length > 0 && (
						<p>Стоит уточнить — {match.data.missing.join(', ')}</p>
					)}
				</section>
			)}
		</aside>
	)
}
