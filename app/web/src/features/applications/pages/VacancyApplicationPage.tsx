'use client'

import { CandidateApplicationForm } from '@features/applications/components/candidate'
import { AuthGuard } from '@features/auth/components'
import { authStore } from '@features/auth/store'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'

export function VacancyApplicationPage() {
	const { id } = useParams<{ id: string }>()
	const search = useSearchParams().toString()
	const suffix = search ? '?' + search : ''
	const path = '/vacancies/' + encodeURIComponent(id)
	const userId = authStore(state => state.user?.id)
	return (
		<AuthGuard
			requiredRole='CANDIDATE'
			redirectTo={
				'/login?returnTo=' + encodeURIComponent(path + '/apply' + suffix)
			}
		>
			<main className='mx-auto w-full max-w-340 px-4 py-8 sm:px-6'>
				<Link
					href={path + suffix}
					className='inline-flex items-center gap-2 text-sm text-blue-700 hover:underline dark:text-blue-300'
				>
					<ArrowLeft className='size-4' aria-hidden />К вакансии
				</Link>
				<h1 className='mt-5 text-3xl font-bold tracking-tight sm:text-[2.5rem] sm:leading-tight'>
					Отклик на вакансию
				</h1>
				<CandidateApplicationForm
					key={userId + ':' + id}
					vacancyId={id}
					back={path + suffix}
				/>
			</main>
		</AuthGuard>
	)
}
