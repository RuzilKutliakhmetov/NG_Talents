import type { IdRouteProps } from '@/types/routes.interface'
import { Suspense } from 'react'

import { Skeleton } from '@/components/ui/Skeleton'
import { VacancyEditorPage } from '@features/employer/pages'

export default function EditVacancyRoute({ params }: IdRouteProps) {
	return (
		<Suspense
			fallback={
				<main className='mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6'>
					<Skeleton className='h-175 rounded-2xl' />
				</main>
			}
		>
			<ResolvedEditVacancyRoute params={params} />
		</Suspense>
	)
}

async function ResolvedEditVacancyRoute({ params }: IdRouteProps) {
	const { id } = await params
	return <VacancyEditorPage vacancyId={id} />
}
