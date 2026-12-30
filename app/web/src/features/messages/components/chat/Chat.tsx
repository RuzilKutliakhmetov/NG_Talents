'use client'

import { normalizeApiError } from '@/api/api-error'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonVariants } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { useRealtimeSocket } from '@/lib/RealtimeProvider'
import type {
	ConversationMessage,
	MessagingRole,
} from '@/types/messages.interface'
import type { VacancyStatus } from '@/types/vacancies.interface'
import { formatLastActiveAt, messagesPath } from '@features/messages/helpers'
import { useConversation } from '@features/messages/hooks'
import { ArrowLeft, ExternalLink, UserRound } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { MessageComposer } from './MessageComposer'
import { MessageHistory } from './MessageHistory'

const vacancyStatusLabels: Record<VacancyStatus, string> = {
	DRAFT: 'Черновик',
	PENDING_MODERATION: 'Ожидает модерации',
	MODERATION: 'На модерации',
	PUBLISHED: 'Опубликована',
	PAUSED: 'Приостановлена',
	CLOSED: 'Закрыта',
	REJECTED: 'Отклонена',
	ARCHIVED: 'В архиве',
	UNPUBLISHED: 'Снята с публикации',
}

export interface ChatPageProps {
	conversationId: string
	role: MessagingRole
	embedded?: boolean
	inWidget?: boolean
	onBack?: () => void
}

export function Chat({
	conversationId,
	role,
	embedded = false,
	inWidget = false,
	onBack,
}: ChatPageProps) {
	const [replyTo, setReplyTo] = useState<ConversationMessage | null>(null)
	const showTemplates = role === 'EMPLOYER' && !inWidget
	const [isOtherParticipantTyping, setIsOtherParticipantTyping] =
		useState(false)
	const conversationQuery = useConversation(
		conversationId,
		role === 'CANDIDATE',
	)
	const realtimeSocket = useRealtimeSocket()
	useEffect(() => {
		if (!realtimeSocket) return
		const handleTyping = (payload: unknown) => {
			if (
				typeof payload === 'object' &&
				payload !== null &&
				'conversationId' in payload &&
				payload.conversationId === conversationId &&
				'isTyping' in payload &&
				typeof payload.isTyping === 'boolean'
			) {
				setIsOtherParticipantTyping(payload.isTyping)
			}
		}
		realtimeSocket.on('messages:typing', handleTyping)
		return () => {
			realtimeSocket.off('messages:typing', handleTyping)
		}
	}, [conversationId, realtimeSocket])
	const detail = conversationQuery.data
	const inboxHref = messagesPath(role)
	const applicationHref =
		role === 'CANDIDATE'
			? `/candidate/applications/${detail?.applicationId ?? ''}`
			: `/employer/applications/${detail?.applicationId ?? ''}`

	return (
		<main
			className={
				embedded
					? 'flex min-h-0 flex-1 flex-col'
					: 'mx-auto flex w-full max-w-5xl flex-1 flex-col px-3 py-4 sm:px-6 sm:py-8'
			}
		>
			<Card
				className={
					embedded
						? 'flex min-h-0 flex-1 flex-col gap-0 rounded-none py-0 shadow-none ring-0'
						: 'flex h-[calc(100vh-7rem)] shrink-0 flex-col gap-0 py-2 '
				}
			>
				<CardHeader className='border-b bg-card px-4 py-3 pb-3!'>
					<div className='flex items-center gap-3'>
						{embedded ? (
							<Button
								type='button'
								variant='ghost'
								size='icon-sm'
								aria-label='К списку диалогов'
								title='К списку диалогов'
								onClick={onBack}
							>
								<ArrowLeft aria-hidden='true' />
							</Button>
						) : (
							<Link
								href={inboxHref}
								className={buttonVariants({
									variant: 'ghost',
									size: 'icon-sm',
								})}
								aria-label='К списку диалогов'
								title='К списку диалогов'
							>
								<ArrowLeft aria-hidden='true' />
							</Link>
						)}
						{conversationQuery.isPending ? (
							<Skeleton className='h-10 flex-1' />
						) : conversationQuery.isError && !detail ? (
							<div className='min-w-0 flex-1'>
								<CardTitle className='text-base'>Диалог недоступен</CardTitle>
								<p role='alert' className='mt-1 text-sm text-destructive'>
									{normalizeApiError(conversationQuery.error).message}
								</p>
							</div>
						) : detail ? (
							<div className='flex min-w-0 flex-1 items-center gap-3'>
								<Avatar size='lg'>
									<AvatarImage
										src={detail.otherParticipant.logoUrl ?? undefined}
										alt=''
									/>
									<AvatarFallback>
										<UserRound aria-hidden='true' />
									</AvatarFallback>
								</Avatar>
								<div className='min-w-0 flex-1'>
									<CardTitle className='truncate text-base'>
										{detail.otherParticipant.displayName}
									</CardTitle>
									{detail.otherParticipant.role === 'EMPLOYER' ? (
										<p className='mt-1 flex items-center gap-1.5 text-xs text-muted-foreground'>
											<span
												aria-hidden='true'
												className={`size-2 rounded-full ${
													detail.otherParticipant.isOnline
														? 'bg-emerald-500'
														: 'bg-muted-foreground/50'
												}`}
											/>
											{detail.otherParticipant.isOnline
												? 'В сети'
												: formatLastActiveAt(
														detail.otherParticipant.lastActiveAt,
													)}
										</p>
									) : null}
								</div>
							</div>
						) : null}
					</div>
				</CardHeader>
				<CardContent className='relative flex min-h-0 flex-1 flex-col gap-0 p-0'>
					{detail ? (
						<div className='absolute left-3 right-3 top-3 z-10 flex min-w-0 items-center justify-between gap-3 rounded-lg border bg-background/95 px-3 py-2 shadow-md backdrop-blur'>
							<div className='min-w-0'>
								<p className='truncate text-sm font-medium'>
									{detail.vacancyTitle}
								</p>
								<Badge variant='outline' className='mt-1'>
									{vacancyStatusLabels[detail.vacancyStatus]}
								</Badge>
							</div>
							<div className='flex shrink-0 items-center gap-1'>
								{detail.vacancyStatus === 'PUBLISHED' && (
									<Link
										href={`/vacancies/${detail.vacancyId}`}
										className={buttonVariants({
											variant: 'outline',
											size: 'sm',
										})}
										target='_blank'
										rel='noreferrer'
									>
										<span className='hidden sm:inline'>Вакансия</span>
										<ExternalLink aria-hidden='true' className='size-3' />
									</Link>
								)}
								<Link
									href={applicationHref}
									className={buttonVariants({ variant: 'outline', size: 'sm' })}
								>
									<span>Отклик</span>
								</Link>
							</div>
						</div>
					) : null}
					{isOtherParticipantTyping ? (
						<p className='mt-16 px-4 text-xs text-muted-foreground'>
							Печатает…
						</p>
					) : null}
					<MessageHistory
						conversationId={conversationId}
						onReply={setReplyTo}
					/>
					<MessageComposer
						conversationId={conversationId}
						detail={detail}
						showTemplates={showTemplates}
						replyTo={replyTo}
						onClearReply={() => setReplyTo(null)}
					/>
				</CardContent>
			</Card>
		</main>
	)
}
