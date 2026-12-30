'use client'

import { buttonVariants } from '@/components/ui/Button'
import { authStore } from '@features/auth/store'
import { VacancyRecommendations } from '@features/candidate/components'
import { type VacancySearchParams } from '@/types/vacancies.interface'
import { VacancyCatalog } from '@features/vacancies/components/catalog'
import { getSearchParamsSignature } from '@features/vacancies/helpers'
import Link from 'next/link'
import { useState } from 'react'

interface VacancyCatalogPageProps {
	searchParams: VacancySearchParams
}

export function VacancyCatalogPage({ searchParams }: VacancyCatalogPageProps) {
	const [expanded, setExpanded] = useState(false)
	const signature = getSearchParamsSignature(searchParams)
	const user = authStore(state => state.user)
	const recommended = searchParams.tab === 'recommendations'
	const isCandidate = user?.role === 'CANDIDATE'
	return (
		<>
			{isCandidate && (
				<nav className='mx-auto flex w-full max-w-340 flex-wrap gap-2 px-4 pt-6 sm:px-6'>
					<Link
						href='/vacancies'
						className={buttonVariants({
							variant: recommended ? 'ghost' : 'default',
						})}
					>
						Все вакансии
					</Link>
					<Link
						href='/vacancies?tab=recommendations'
						className={buttonVariants({
							variant: recommended ? 'default' : 'ghost',
						})}
					>
						Рекомендации
					</Link>
					<Link
						href='/candidate/favorites'
						className={buttonVariants({ variant: 'ghost' })}
					>
						Избранное
					</Link>
					<Link
						href='/candidate/history'
						className={buttonVariants({ variant: 'ghost' })}
					>
						История
					</Link>
				</nav>
			)}
			{isCandidate && recommended ? (
				<main className='mx-auto w-full max-w-6xl px-4 py-6 sm:px-6'>
					<VacancyRecommendations key={user.id} userId={user.id} />
				</main>
			) : (
				<VacancyCatalog
					key={signature}
					expanded={expanded}
					toggleFilters={() => setExpanded(value => !value)}
					initialSearchParams={searchParams}
				/>
			)}
		</>
	)
}
