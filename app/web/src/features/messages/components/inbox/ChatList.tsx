import { normalizeApiError } from '@/api/api-error'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import type { MessagingRole } from '@/types/messages.interface'
import { messagesPath } from '@features/messages/helpers'
import {
	type useConversations,
	useCurrentUserId,
} from '@features/messages/hooks'
import { MessageSquare } from 'lucide-react'
import Link from 'next/link'
import { ChatPreview } from './ChatPreview'

interface ChatListProps {
	query: ReturnType<typeof useConversations>
	role: MessagingRole
	compact?: boolean
	selectedId?: string | null
	onSelect: (id: string) => void
}

export function ChatList({
	query,
	role,
	compact = false,
	selectedId,
	onSelect,
}: ChatListProps) {
	const userId = useCurrentUserId()
	if (query.isPending)
		return (
			<div
				className='min-h-0 flex-1 space-y-3 overflow-y-auto p-4'
				aria-label='Загружаем диалоги'
			>
				{Array.from({ length: compact ? 4 : 5 }, (_, index) => (
					<Skeleton
						key={index}
						className={compact ? 'h-16 w-full' : 'h-20 w-full'}
					/>
				))}
			</div>
		)
	if (query.isError)
		return (
			<div className='flex flex-1 flex-col items-center justify-center p-5 text-center'>
				<p role='alert' className='text-sm text-destructive'>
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
			</div>
		)
	if (!query.data.items.length)
		return compact ? (
			<p className='px-5 py-8 text-center text-sm text-muted-foreground'>
				Диалогов пока нет
			</p>
		) : (
			<div className='flex flex-1 flex-col items-center justify-center gap-3 p-12 text-center'>
				<MessageSquare
					aria-hidden='true'
					className='size-10 text-muted-foreground'
				/>
				<div>
					<p className='font-medium'>Диалогов пока нет</p>
					<p className='mt-1 text-sm text-muted-foreground'>
						Диалог появится после создания отклика на вакансию.
					</p>
				</div>
			</div>
		)
	return (
		<ul
			className={
				compact ? 'divide-y' : 'min-h-0 flex-1 divide-y overflow-y-auto'
			}
		>
			{query.data.items.map(conversation => {
				const { id } = conversation
				const content = (
					<ChatPreview
						conversation={conversation}
						role={role}
						compact={compact}
						userId={userId}
					/>
				)
				return (
					<li key={id}>
						{compact ? (
							<button
								type='button'
								onClick={() => onSelect(id)}
								className='flex w-full min-w-0 items-start gap-3 px-4 py-3 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
							>
								{content}
							</button>
						) : (
							<Link
								href={`${messagesPath(role)}/${id}`}
								onClick={event => {
									event.preventDefault()
									onSelect(id)
								}}
								aria-current={selectedId === id ? 'page' : undefined}
								className='flex min-w-0 items-center gap-4 px-4 py-4 outline-none transition-colors border-l-4 border-transparent hover:bg-muted/50 aria-[current=page]:border-primary aria-[current=page]:bg-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6'
							>
								{content}
							</Link>
						)}
					</li>
				)
			})}
		</ul>
	)
}
