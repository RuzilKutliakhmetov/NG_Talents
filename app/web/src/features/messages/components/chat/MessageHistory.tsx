import { normalizeApiError } from '@/api/api-error'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import type { ConversationMessage } from '@/types/messages.interface'
import { ScrollArea } from '@base-ui/react/scroll-area'
import { isSameLocalDay } from '@features/messages/helpers'
import {
	useConversationMessages,
	useCurrentUserId,
	useMarkConversationRead,
} from '@features/messages/hooks'
import { useEffect, useMemo, useRef } from 'react'
import { toast } from 'sonner'
import { MessageItem } from './MessageItem'

interface MessageHistoryProps {
	conversationId: string
	onReply: (message: ConversationMessage) => void
}

export function MessageHistory({
	conversationId,
	onReply,
}: MessageHistoryProps) {
	const currentUserId = useCurrentUserId()
	const scrollContainerRef = useRef<HTMLDivElement>(null)
	const olderMessagesRef = useRef<HTMLDivElement>(null)
	const bottomRef = useRef<HTMLDivElement>(null)
	const previousLastMessageId = useRef<string | null>(null)
	const messagesQuery = useConversationMessages(conversationId)
	const { fetchNextPage, hasNextPage, isFetchingNextPage } = messagesQuery
	const { mutate: markRead } = useMarkConversationRead(conversationId)
	const messages = useMemo(
		() =>
			[...(messagesQuery.data?.pages ?? [])]
				.reverse()
				.flatMap(page => page.items),
		[messagesQuery.data],
	)
	const lastMessageId = messages.at(-1)?.id ?? null
	useEffect(() => {
		if (!messagesQuery.dataUpdatedAt) return
		markRead(undefined, {
			onError: error => toast.error(normalizeApiError(error).message),
		})
	}, [conversationId, markRead, messagesQuery.dataUpdatedAt])

	useEffect(() => {
		if (!lastMessageId || previousLastMessageId.current === lastMessageId) {
			return
		}
		bottomRef.current?.scrollIntoView({
			behavior: previousLastMessageId.current ? 'smooth' : 'instant',
			block: 'end',
		})
		previousLastMessageId.current = lastMessageId
	}, [lastMessageId])

	useEffect(() => {
		const root = scrollContainerRef.current
		const sentinel = olderMessagesRef.current
		if (!root || !sentinel || !hasNextPage) return

		const observer = new IntersectionObserver(
			entries => {
				if (!entries[0]?.isIntersecting || isFetchingNextPage || !hasNextPage) {
					return
				}

				const oldScrollHeight = root.scrollHeight
				const oldScrollTop = root.scrollTop
				void fetchNextPage()
					.then(() => {
						requestAnimationFrame(() => {
							root.scrollTop =
								oldScrollTop + root.scrollHeight - oldScrollHeight
						})
					})
					.catch((error: unknown) =>
						toast.error(normalizeApiError(error).message),
					)
			},
			{ root, rootMargin: '80px 0px 0px 0px' },
		)

		observer.observe(sentinel)
		return () => observer.disconnect()
	}, [fetchNextPage, hasNextPage, isFetchingNextPage])
	return (
		<>
			{' '}
			{messagesQuery.isError ? (
				<div className='m-4 mt-16 rounded-md border p-5 text-center'>
					<p role='alert' className='text-sm text-destructive'>
						{normalizeApiError(messagesQuery.error).message}
					</p>
					<Button
						type='button'
						variant='outline'
						className='mt-3'
						onClick={() => void messagesQuery.refetch()}
					>
						Повторить
					</Button>
				</div>
			) : messagesQuery.isPending ? (
				<div className='flex flex-1 flex-col justify-end gap-3 px-4 pb-4 pt-16'>
					<Skeleton className='h-14 w-2/3 self-start' />
					<Skeleton className='h-14 w-2/3 self-end' />
					<Skeleton className='h-14 w-1/2 self-start' />
				</div>
			) : (
				<ScrollArea.Root className='relative min-h-0 flex-1 overflow-hidden bg-canvas'>
					<ScrollArea.Viewport
						ref={scrollContainerRef}
						tabIndex={0}
						className='h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
						aria-label='История переписки'
						aria-live='polite'
					>
						<ScrollArea.Content className='flex min-h-full flex-col gap-4 px-4 pb-5 pt-16'>
							<div
								ref={olderMessagesRef}
								className='flex h-8 shrink-0 items-center justify-center text-xs text-muted-foreground'
							>
								{isFetchingNextPage
									? 'Загружаем предыдущие сообщения…'
									: hasNextPage
										? 'Прокрутите вверх, чтобы загрузить историю'
										: ''}
							</div>
							{messages.length === 0 ? (
								<p className='py-12 text-center text-sm text-muted-foreground'>
									Начните переписку — отправьте первое сообщение.
								</p>
							) : (
								messages.map((message, index) => {
									const ownMessage = message.senderId === currentUserId
									const previousMessage = messages[index - 1]
									const showDate =
										!previousMessage ||
										!isSameLocalDay(
											new Date(previousMessage.createdAt),
											new Date(message.createdAt),
										)
									return (
										<MessageItem
											key={message.id}
											message={message}
											ownMessage={ownMessage}
											showDate={showDate}
											onReply={onReply}
										/>
									)
								})
							)}
							<div ref={bottomRef} />
						</ScrollArea.Content>
					</ScrollArea.Viewport>
					<ScrollArea.Scrollbar className='m-1 flex w-1.5 justify-center rounded-full bg-muted opacity-0 transition-opacity data-hovering:opacity-100 data-scrolling:opacity-100'>
						<ScrollArea.Thumb className='w-full rounded-full bg-muted-foreground/50' />
					</ScrollArea.Scrollbar>
				</ScrollArea.Root>
			)}
		</>
	)
}
