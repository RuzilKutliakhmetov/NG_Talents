'use client'

import { normalizeApiError } from '@/api/api-error'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { ResumeEditorForm } from '@features/candidate/components/resumes'
import {
	useCandidateProfile,
	useCreateStructuredResume,
	useStructuredResume,
	useUpdateStructuredResume,
} from '@features/candidate/hooks'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

interface ResumeEditorPageProps {
	id?: string
}

export function ResumeEditorPage({ id }: ResumeEditorPageProps) {
	const router = useRouter()
	const resumeQuery = useStructuredResume(id ?? '')
	const profileQuery = useCandidateProfile()
	const create = useCreateStructuredResume()
	const update = useUpdateStructuredResume(id ?? '')

	if ((id && resumeQuery.isPending) || profileQuery.isPending) {
		return (
			<main className='mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6'>
				<Skeleton className='h-96 rounded-2xl' />
			</main>
		)
	}

	if ((id && resumeQuery.isError) || profileQuery.isError) {
		const error = resumeQuery.isError ? resumeQuery.error : profileQuery.error
		return (
			<main className='mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6'>
				<Card className='p-6' role='alert'>
					<p className='text-sm text-destructive'>
						{normalizeApiError(error).message}
					</p>
					<Button
						onClick={() =>
							void (resumeQuery.isError
								? resumeQuery.refetch()
								: profileQuery.refetch())
						}
					>
						Повторить
					</Button>
				</Card>
			</main>
		)
	}

	return (
		<ResumeEditorForm
			key={id ?? 'new'}
			resume={id ? resumeQuery.data : undefined}
			profile={id ? undefined : profileQuery.data}
			account={profileQuery.data}
			saving={id ? update.isPending : create.isPending}
			onSave={async input => {
				try {
					const saved = id
						? await update.mutateAsync(input)
						: await create.mutateAsync(input)
					toast.success(id ? 'Резюме сохранено.' : 'Черновик создан.')
					router.push(`/candidate/resumes/${saved.id}`)
				} catch (error) {
					toast.error(normalizeApiError(error).message)
				}
			}}
		/>
	)
}
