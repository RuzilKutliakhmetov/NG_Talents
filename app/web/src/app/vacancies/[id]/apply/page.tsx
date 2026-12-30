import { Skeleton } from '@/components/ui/Skeleton'
import { VacancyApplicationPage } from '@features/applications/pages'
import { Suspense } from 'react'

export default function ApplyPage() {
	return (
		<Suspense
			fallback={
				<Skeleton className='mx-auto my-8 h-96 w-full max-w-workspace' />
			}
		>
			<VacancyApplicationPage />
		</Suspense>
	)
}
