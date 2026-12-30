'use client'

import { normalizeApiError } from '@/api/api-error'
import { Button, buttonVariants } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { ProfileCompletenessCard } from '@features/candidate/components/profile'
import {
	ResumeListItem,
	ResumeStatistics,
} from '@features/candidate/components/resumes'
import {
	useResumeActions,
	useStructuredResumes,
} from '@features/candidate/hooks'
import { cn } from 'cn'
import { Plus } from 'lucide-react'
import Link from 'next/link'

export function CandidateResumesPage() {
	const query = useStructuredResumes()
	const actions = useResumeActions()

	if (query.isPending) {
		return (
			<main className='mx-auto w-full max-w-340 flex-1 px-4 py-8 sm:px-6'>
				<Skeleton className='h-80 rounded-2xl' />
			</main>
		)
	}

	if (query.isError) {
		return (
			<main className='mx-auto w-full max-w-340 flex-1 px-4 py-8 sm:px-6'>
				<Card className='p-6' role='alert'>
					<p className='text-sm text-destructive'>
						{normalizeApiError(query.error).message}
					</p>
					<Button
						type='button'
						variant='outline'
						className='mt-3'
						onClick={() => void query.refetch()}
					>
						Повторить
					</Button>
				</Card>
			</main>
		)
	}

	return (
		<main className='mx-auto w-full max-w-340 flex-1 px-4 py-8 sm:px-6'>
			<h1 className='mb-6 text-3xl font-bold tracking-tight sm:text-4xl'>
				Мои резюме
			</h1>
			<div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20.5rem]'>
				<Card>
					<CardHeader className='border-b sm:flex-row sm:items-center sm:justify-between'>
						<CardTitle>Резюме для откликов</CardTitle>
						<Link
							href='/candidate/resumes/new'
							className={cn(buttonVariants({ size: 'sm' }))}
						>
							<Plus aria-hidden='true' />
							Создать резюме
						</Link>
					</CardHeader>
					<CardContent className='gap-0 px-0 py-0'>
						{query.data.length === 0 ? (
							<div className='p-10 text-center'>
								<p className='font-medium'>У вас пока нет резюме</p>
								<p className='mt-1 text-sm text-muted-foreground'>
									Создайте структурированное резюме для откликов.
								</p>
							</div>
						) : (
							<ul className='divide-y'>
								{query.data.map(resume => (
									<ResumeListItem
										key={resume.id}
										resume={resume}
										actions={actions}
									/>
								))}
							</ul>
						)}
					</CardContent>
				</Card>
				<aside>
					<ProfileCompletenessCard />
					<Link href='/candidate/profile' className='text-primary underline'>
						Редактировать профиль
					</Link>
				</aside>
			</div>
			<ResumeStatistics resumes={query.data ?? []} />
		</main>
	)
}
