'use client'

import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { VacancyDescription } from './VacancyDescription'
import { VacancyHeader, type VacancyHeaderProps } from './VacancyHeader'
import { VacancySidebar } from './VacancySidebar'

export function VacancyDetails({
	vacancy,
	backHref,
	management,
}: VacancyHeaderProps) {
	return (
		<main className='mx-auto w-full max-w-340 flex-1 px-4 py-7 sm:px-6'>
			<Link
				href={backHref}
				className='mb-5 inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:underline dark:text-blue-300'
			>
				<ArrowLeft aria-hidden className='size-4' />{' '}
				{management ? 'К списку вакансий' : 'К результатам поиска'}
			</Link>
			<div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20.5rem]'>
				<div className='min-w-0 space-y-5 wrap-anywhere'>
					<VacancyHeader
						vacancy={vacancy}
						management={management}
						backHref={backHref}
					/>
					<VacancyDescription vacancy={vacancy} />
				</div>
				<VacancySidebar vacancy={vacancy} />
			</div>
		</main>
	)
}
