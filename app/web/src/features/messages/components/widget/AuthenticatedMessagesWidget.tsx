import { Badge } from '@/components/ui/Badge'
import { Button, buttonVariants } from '@/components/ui/Button'
import type { MessagingRole } from '@/types/messages.interface'
import { ChatPage } from '@features/messages/components/chat'
import { ChatList } from '@features/messages/components/inbox'
import { formatUnreadCount, messagesPath } from '@features/messages/helpers'
import {
	useConversations,
	useMessageUnreadCount,
} from '@features/messages/hooks'
import { cn } from 'cn'
import { Maximize2, MessageSquare, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

export function AuthenticatedMessagesWidget({ role }: { role: MessagingRole }) {
	const [isOpen, setIsOpen] = useState(false)
	const [selectedConversationId, setSelectedConversationId] = useState<
		string | null
	>(null)
	const openButtonRef = useRef<HTMLButtonElement>(null)
	const closeButtonRef = useRef<HTMLButtonElement>(null)
	const wasOpenRef = useRef(false)
	const conversationsQuery = useConversations({ page: 1, limit: 8 })
	const unreadQuery = useMessageUnreadCount()
	const unreadCount = unreadQuery.data ?? 0

	useEffect(() => {
		if (!isOpen) {
			if (wasOpenRef.current) openButtonRef.current?.focus()
			wasOpenRef.current = false
			return
		}

		wasOpenRef.current = true
		closeButtonRef.current?.focus()
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				setIsOpen(false)
			}
		}
		window.addEventListener('keydown', handleKeyDown)
		return () => window.removeEventListener('keydown', handleKeyDown)
	}, [isOpen])

	const closePanel = () => {
		setIsOpen(false)
	}

	return (
		<aside className='fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3'>
			<section
				id='candidate-messages-panel'
				aria-labelledby='candidate-messages-title'
				hidden={!isOpen}
				className={cn(
					'h-[min(34rem,calc(100dvh-6rem))] min-h-[min(34rem,calc(100dvh-6rem))] w-[calc(100vw-2rem)] shrink-0 flex-col overflow-hidden rounded-xl border bg-background shadow-xl sm:w-96',
					isOpen ? 'flex' : 'hidden',
				)}
			>
				<header className='flex items-center justify-between border-b px-4 py-3'>
					<div className='min-w-0'>
						<h2 id='candidate-messages-title' className='font-semibold'>
							Чаты
						</h2>
						{unreadQuery.isError ? (
							<p role='alert' className='text-xs text-destructive'>
								Не удалось обновить счётчик непрочитанных.
							</p>
						) : null}
					</div>
					<div className='flex items-center gap-1'>
						<Link
							href={messagesPath(role)}
							onClick={closePanel}
							className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
							aria-label='Открыть все сообщения'
							title='Открыть все сообщения'
						>
							<Maximize2 aria-hidden='true' />
						</Link>
						<Button
							ref={closeButtonRef}
							type='button'
							variant='ghost'
							size='icon-sm'
							aria-label='Закрыть сообщения'
							onClick={closePanel}
						>
							<X aria-hidden='true' />
						</Button>
					</div>
				</header>

				<div
					className={cn(
						'min-h-0 flex-1',
						selectedConversationId
							? 'flex overflow-hidden'
							: 'overflow-y-auto overscroll-contain',
					)}
				>
					{selectedConversationId ? (
						<ChatPage
							key={selectedConversationId}
							conversationId={selectedConversationId}
							role={role}
							embedded
							inWidget
							onBack={() => setSelectedConversationId(null)}
						/>
					) : (
						<ChatList
							compact
							query={conversationsQuery}
							role={role}
							onSelect={setSelectedConversationId}
						/>
					)}
				</div>
			</section>

			{!isOpen ? (
				<Button
					ref={openButtonRef}
					type='button'
					aria-label={
						unreadCount > 0
							? `Открыть сообщения, непрочитанных: ${unreadCount}`
							: 'Открыть сообщения'
					}
					aria-expanded={false}
					aria-controls='candidate-messages-panel'
					className={cn(
						'relative h-12 rounded-full px-4 shadow-lg',
						unreadCount > 0 && 'ring-2 ring-primary ring-offset-2',
					)}
					onClick={() => setIsOpen(true)}
				>
					<MessageSquare aria-hidden='true' />
					<span className='sr-only sm:not-sr-only'>Чаты</span>
					{unreadCount > 0 ? (
						<Badge className='absolute -right-2 -top-2 min-w-5 justify-center rounded-full px-1'>
							{formatUnreadCount(unreadCount)}
						</Badge>
					) : null}
				</Button>
			) : null}
		</aside>
	)
}
