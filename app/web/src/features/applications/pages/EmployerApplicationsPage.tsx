'use client'

import { buttonVariants } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { ApplicationBoard } from '@features/applications/components/employer'
import { authStore } from '@features/auth/store'
import { useEmployerId } from '@features/employer/hooks'
import Link from 'next/link'
import { Suspense } from 'react'

export function EmployerApplicationsPage() {
	const userId = authStore(s => s.user?.id)
	const employerId = useEmployerId(userId)
	if (!employerId)
		return (
			<main className='p-8'>
				<h1 className='mb-4 text-xl font-bold'>Компания не подключена</h1>
				<Link className={buttonVariants()} href='/employer/company'>
					Подключить компанию
				</Link>
			</main>
		)
	return (
		<Suspense fallback={<Skeleton className='h-80' />}>
			<ApplicationBoard key={employerId} employerId={employerId} />
		</Suspense>
	)
}
