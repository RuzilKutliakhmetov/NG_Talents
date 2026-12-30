import type { IdRouteProps } from '@/types/routes.interface'
import { Suspense } from 'react'

import { Skeleton } from '@/components/ui/Skeleton'
import { VacancyEditorPage } from '@features/employer/pages'

export default function ViewVacancyRoute({ params }: IdRouteProps) {
	return (
		<Suspense
			fallback={
				<main className='mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6'>
					<Skeleton className='h-[700px] rounded-2xl' />
				</main>
			}
		>
			<ResolvedViewVacancyRoute params={params} />
		</Suspense>
	)
}

async function ResolvedViewVacancyRoute({ params }: IdRouteProps) {
	const { id } = await params
	return <VacancyEditorPage preview vacancyId={id} />
}
