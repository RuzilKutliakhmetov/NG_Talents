import type { IdRouteProps } from '@/types/routes.interface'
import { Suspense } from 'react'

import { Skeleton } from '@/components/ui/Skeleton'
import { CandidateApplicationDetailPage } from '@features/applications/pages'
import { AuthGuard } from '@features/auth/components'

export const instant = false

export default function CandidateApplicationRoute({ params }: IdRouteProps) {
	return (
		<AuthGuard requiredRole='CANDIDATE'>
			<Suspense
				fallback={
					<main className='mx-auto w-full max-w-5xl flex-1 space-y-4 px-4 py-8 sm:px-6'>
						<Skeleton className='h-48 rounded-2xl' />
						<Skeleton className='h-72 rounded-2xl' />
					</main>
				}
			>
				<ResolvedCandidateApplicationRoute params={params} />
			</Suspense>
		</AuthGuard>
	)
}

async function ResolvedCandidateApplicationRoute({ params }: IdRouteProps) {
	const { id } = await params
	return <CandidateApplicationDetailPage id={id} />
}
