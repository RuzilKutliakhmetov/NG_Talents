'use client'

import { normalizeApiError } from '@/api/api-error'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { CandidateProfileForm } from '@features/candidate/components/profile'
import { useCandidateProfile } from '@features/candidate/hooks'

export function CandidateProfilePage() {
	const profileQuery = useCandidateProfile()

	if (profileQuery.isPending) {
		return (
			<main className='mx-auto w-full max-w-340 flex-1 px-4 py-8 sm:px-6'>
				<Skeleton className='h-96 rounded-2xl' />
			</main>
		)
	}

	if (profileQuery.isError) {
		return (
			<main className='mx-auto w-full max-w-340 flex-1 px-4 py-8 sm:px-6'>
				<Card className='p-6' role='alert'>
					<p className='text-sm text-destructive'>
						{normalizeApiError(profileQuery.error).message}
					</p>
					<Button
						type='button'
						variant='outline'
						className='mt-3'
						onClick={() => void profileQuery.refetch()}
					>
						Повторить
					</Button>
				</Card>
			</main>
		)
	}

	return (
		<CandidateProfileForm
			key={profileQuery.data.updatedAt}
			profile={profileQuery.data}
		/>
	)
}
