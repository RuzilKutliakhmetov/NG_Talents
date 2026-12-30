import type { IdRouteProps } from '@/types/routes.interface'
import { Suspense } from 'react'

import { Skeleton } from '@/components/ui/Skeleton'
import { AuthGuard } from '@features/auth/components'
import { ChatPage } from '@features/messages/components'

export const instant = false

export default function CandidateConversationRoute({ params }: IdRouteProps) {
	return (
		<AuthGuard requiredRole='CANDIDATE'>
			<Suspense
				fallback={
					<main className='mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6'>
						<Skeleton className='h-[calc(100vh-7rem)] rounded-2xl' />
					</main>
				}
			>
				<ResolvedCandidateConversationRoute params={params} />
			</Suspense>
		</AuthGuard>
	)
}

async function ResolvedCandidateConversationRoute({ params }: IdRouteProps) {
	const { id } = await params
	return <ChatPage conversationId={id} role='CANDIDATE' />
}
