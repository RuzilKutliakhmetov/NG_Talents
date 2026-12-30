import { Badge } from '@/components/ui/Badge'
import type {
	ConversationSummary,
	MessagingRole,
} from '@/types/messages.interface'
import {
	formatConversationDate,
	formatUnreadCount,
	getSenderName,
} from '@features/messages/helpers'
import { cn } from 'cn'
import { UserRound } from 'lucide-react'

const applicationStatusLabels: Record<string, string> = {
	NEW: 'Новый',
	VIEWED: 'Просмотрен',
	IN_REVIEW: 'На рассмотрении',
	INTERVIEW: 'Собеседование',
	OFFER: 'Предложение',
	HIRED: 'Нанят',
	REJECTED: 'Отклонён',
	WITHDRAWN: 'Отозван',
}

interface ChatPreviewProps {
	conversation: ConversationSummary
	role: MessagingRole
	compact: boolean
	userId: string | null
}

export function ChatPreview({
	conversation,
	role,
	compact,
	userId,
}: ChatPreviewProps) {
	const {
		otherParticipant,
		vacancyTitle,
		organizationName,
		applicationStatus,
		lastMessage,
		updatedAt,
		unreadCount,
	} = conversation
	const employer = role === 'EMPLOYER'
	const timestamp = lastMessage?.createdAt ?? updatedAt
	const sender =
		lastMessage &&
		(lastMessage.senderId === userId
			? 'Вы'
			: getSenderName(lastMessage) || otherParticipant.displayName)
	return (
		<>
			<span
				className={cn(
					'flex shrink-0 items-center justify-center bg-secondary text-secondary-foreground',
					compact ? 'mt-1 size-9 rounded-full' : 'size-11 rounded-xl',
				)}
			>
				<UserRound
					aria-hidden='true'
					className={compact ? 'size-4' : undefined}
				/>
			</span>
			<span className='min-w-0 flex-1'>
				<span className='flex flex-wrap items-center gap-x-2 gap-y-1'>
					<span className={cn('truncate font-semibold', compact && 'text-sm')}>
						{employer ? otherParticipant.displayName : vacancyTitle}
					</span>
					{!compact && (
						<Badge variant='outline'>
							{applicationStatusLabels[applicationStatus] ?? applicationStatus}
						</Badge>
					)}
				</span>
				<span
					className={cn(
						'block truncate text-muted-foreground',
						compact ? 'text-xs' : 'mt-1 text-sm',
					)}
				>
					{employer ? vacancyTitle : organizationName}
				</span>
				<span
					className={cn(
						'mt-1 block truncate',
						compact ? 'text-xs' : 'text-sm text-muted-foreground',
					)}
				>
					{lastMessage
						? `${sender}: ${lastMessage.body}`
						: 'Сообщений пока нет'}
				</span>
			</span>
			<span
				className={cn(
					'flex shrink-0 flex-col items-end text-right',
					compact ? 'gap-1' : 'gap-2',
				)}
			>
				<time
					dateTime={timestamp}
					className={cn(
						'whitespace-nowrap text-[10px] text-muted-foreground',
						!compact && 'sm:text-xs',
					)}
				>
					{formatConversationDate(timestamp)}
				</time>
				{unreadCount > 0 && (
					<Badge>
						{compact ? formatUnreadCount(unreadCount) : unreadCount}
					</Badge>
				)}
			</span>
		</>
	)
}
