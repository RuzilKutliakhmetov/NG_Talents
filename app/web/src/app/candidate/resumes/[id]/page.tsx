import type { IdRouteProps } from '@/types/routes.interface'
import { Suspense } from 'react'

import { Skeleton } from '@/components/ui/Skeleton'
import { AuthGuard } from '@features/auth/components'
import { ResumeEditorPage } from '@features/candidate/pages'

export const instant = false

export default function ResumeRoute({ params }: IdRouteProps) {
	return (
		<AuthGuard requiredRole='CANDIDATE'>
			<Suspense
				fallback={
					<main className='mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6'>
						<Skeleton className='h-96 rounded-2xl' />
					</main>
				}
			>
				<ResolvedResumeRoute params={params} />
			</Suspense>
		</AuthGuard>
	)
}

async function ResolvedResumeRoute({ params }: IdRouteProps) {
	const { id } = await params
	return <ResumeEditorPage id={id} />
}
