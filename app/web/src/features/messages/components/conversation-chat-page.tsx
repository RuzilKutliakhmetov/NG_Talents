'use client'

import { ScrollArea } from '@base-ui/react/scroll-area'
import {
	ArrowLeft,
	Check,
	CheckCheck,
	Download,
	ExternalLink,
	FileText,
	Paperclip,
	Reply,
	Send,
	UserRound,
} from 'lucide-react'
import Link from 'next/link'
import {
	Fragment,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from 'react'
import { toast } from 'sonner'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { authStore } from '@/features/auth/store'
import { useRealtimeSocket } from '@/features/realtime/realtime-provider'
import { normalizeApiError } from '@/lib/api/api-error'
import type { VacancyStatus } from '@/types/api'
import { createMessageTemplate } from '../api'

import { cn } from 'cn'
import Image from 'next/image'
import {
	useConversation,
	useConversationMessages,
	useMarkConversationRead,
	useMessageTemplates,
	useSendMessage,
} from '../hooks'
import type { ConversationMessage } from '../types'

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

const defaultMessageTemplates = [
	{
		id: 'interview',
		title: 'Приглашение на собеседование',
		body: 'Здравствуйте! Хотим пригласить вас на собеседование по вакансии «{{vacancyTitle}}». Подскажите, когда вам удобно созвониться?',
	},
	{
		id: 'documents',
		title: 'Запрос документов',
		body: 'Здравствуйте! Для продолжения рассмотрения отклика пришлите, пожалуйста, необходимые документы.',
	},
	{
		id: 'thanks',
		title: 'Благодарность за отклик',
		body: 'Спасибо за отклик на вакансию «{{vacancyTitle}}». Мы изучим резюме и вернёмся с ответом.',
	},
]

interface ConversationChatPageProps {
	conversationId: string
	role: 'CANDIDATE' | 'EMPLOYER'
	embedded?: boolean
	inWidget?: boolean
	onBack?: () => void
}

function formatMessageDate(value: string): string {
	return new Intl.DateTimeFormat('ru-RU', {
		hour: '2-digit',
		minute: '2-digit',
	}).format(new Date(value))
}

function isSameLocalDay(left: Date, right: Date): boolean {
	return (
		left.getFullYear() === right.getFullYear() &&
		left.getMonth() === right.getMonth() &&
		left.getDate() === right.getDate()
	)
}

function isYesterday(date: Date, now: Date): boolean {
	const yesterday = new Date(
		now.getFullYear(),
		now.getMonth(),
		now.getDate() - 1,
	)
	return isSameLocalDay(date, yesterday)
}

function formatMessageDay(value: string): string {
	const date = new Date(value)
	const now = new Date()
	if (isSameLocalDay(date, now)) return 'Сегодня'
	if (isYesterday(date, now)) return 'Вчера'
	return new Intl.DateTimeFormat('ru-RU', {
		day: 'numeric',
		month: 'long',
	}).format(date)
}

function formatLastActiveAt(value: string | null | undefined): string {
	if (!value) return 'Время последней активности неизвестно'
	const lastActiveAt = new Date(value)
	if (Number.isNaN(lastActiveAt.getTime())) {
		return 'Время последней активности неизвестно'
	}

	const now = new Date()
	if (isSameLocalDay(lastActiveAt, now)) {
		return new Intl.DateTimeFormat('ru-RU', {
			hour: '2-digit',
			minute: '2-digit',
		}).format(lastActiveAt)
	}
	if (isYesterday(lastActiveAt, now)) return 'Вчера'

	return 'Был онлайн недавно'
}

function getSenderName(message: Pick<ConversationMessage, 'sender'>): string {
	return [message.sender.firstName, message.sender.lastName]
		.filter(Boolean)
		.join(' ')
}

function resizeMessageDraft(textarea: HTMLTextAreaElement): void {
	textarea.style.height = 'auto'
	const maxHeight = Number.parseFloat(getComputedStyle(textarea).maxHeight)
	const nextHeight = Math.min(textarea.scrollHeight, maxHeight)
	textarea.style.height = `${nextHeight}px`
	textarea.style.overflowY =
		textarea.scrollHeight > maxHeight ? 'auto' : 'hidden'
}

function formatFileSize(size: number): string {
	if (size < 1024) return `${size} Б`
	if (size < 1024 * 1024) return `${Math.round(size / 1024)} КБ`
	return `${(size / (1024 * 1024)).toFixed(1)} МБ`
}

export function ConversationChatPage({
	conversationId,
	role,
	embedded = false,
	inWidget = false,
	onBack,
}: ConversationChatPageProps) {
	const currentUserId = authStore(state => state.user?.id)
	const [draft, setDraft] = useState('')
	const [replyTo, setReplyTo] = useState<ConversationMessage | null>(null)
	const [attachments, setAttachments] = useState<File[]>([])
	const [templatesOpen, setTemplatesOpen] = useState(false)
	const showTemplates = role === 'EMPLOYER' && !inWidget
	const attachmentInputRef = useRef<HTMLInputElement>(null)
	const [isOtherParticipantTyping, setIsOtherParticipantTyping] =
		useState(false)
	const draftTextareaRef = useRef<HTMLTextAreaElement>(null)
	const loadedDraftKeyRef = useRef<string | null>(null)
	const [retryRequest, setRetryRequest] = useState<{
		body: string
		clientMessageId: string
	} | null>(null)
	const scrollContainerRef = useRef<HTMLDivElement>(null)
	const olderMessagesRef = useRef<HTMLDivElement>(null)
	const bottomRef = useRef<HTMLDivElement>(null)
	const previousLastMessageId = useRef<string | null>(null)

	const conversationQuery = useConversation(
		conversationId,
		role === 'CANDIDATE',
	)
	const messagesQuery = useConversationMessages(conversationId)
	const { fetchNextPage, hasNextPage, isFetchingNextPage } = messagesQuery
	const { mutate: markRead } = useMarkConversationRead(conversationId)
	const sendMessage = useSendMessage(conversationId)
	const realtimeSocket = useRealtimeSocket()
	const templatesQuery = useMessageTemplates(showTemplates)
	const draftStorageKey = currentUserId
		? `ng-talents:messages:draft:${currentUserId}:${conversationId}`
		: null

	useEffect(() => {
		if (!draftStorageKey) {
			loadedDraftKeyRef.current = null
			// eslint-disable-next-line react-hooks/set-state-in-effect
			setDraft('')
			return
		}
		try {
			setDraft(window.localStorage.getItem(draftStorageKey) ?? '')
			loadedDraftKeyRef.current = draftStorageKey
		} catch {
			loadedDraftKeyRef.current = draftStorageKey
			setDraft('')
		}
	}, [draftStorageKey])

	useEffect(() => {
		if (!draftStorageKey || loadedDraftKeyRef.current !== draftStorageKey)
			return
		try {
			if (draft.trim()) {
				window.localStorage.setItem(draftStorageKey, draft)
			} else {
				window.localStorage.removeItem(draftStorageKey)
			}
		} catch {
			// Draft persistence is optional when browser storage is unavailable.
		}
	}, [draft, draftStorageKey])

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

	useEffect(() => {
		if (!realtimeSocket || !conversationQuery.data) return
		const isTyping = Boolean(draft.trim())
		realtimeSocket.emit('messages:typing', { conversationId, isTyping })
		if (!isTyping) return
		const timer = window.setTimeout(() => {
			realtimeSocket.emit('messages:typing', {
				conversationId,
				isTyping: false,
			})
		}, 3000)
		return () => window.clearTimeout(timer)
	}, [conversationId, draft, realtimeSocket, conversationQuery.data])

	const messages = useMemo(
		() =>
			[...(messagesQuery.data?.pages ?? [])]
				.reverse()
				.flatMap(page => page.items),
		[messagesQuery.data],
	)
	const lastMessageId = messages.at(-1)?.id ?? null

	useLayoutEffect(() => {
		if (draftTextareaRef.current) {
			resizeMessageDraft(draftTextareaRef.current)
		}
	}, [draft])

	useEffect(() => {
		const resizeOnWindowChange = () => {
			if (draftTextareaRef.current) {
				resizeMessageDraft(draftTextareaRef.current)
			}
		}
		window.addEventListener('resize', resizeOnWindowChange)
		return () => window.removeEventListener('resize', resizeOnWindowChange)
	}, [])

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

	const handleSend = async () => {
		const body = draft.trim()
		if (!body || sendMessage.isPending) return

		const request =
			retryRequest?.body === body
				? retryRequest
				: {
						body,
						clientMessageId: crypto.randomUUID(),
						...(replyTo ? { replyToId: replyTo.id } : {}),
					}
		setRetryRequest(request)
		try {
			await sendMessage.mutateAsync({ input: request, files: attachments })
			setDraft('')
			setReplyTo(null)
			setAttachments([])
			setRetryRequest(null)
		} catch (error) {
			toast.error(normalizeApiError(error).message)
		}
	}

	const detail = conversationQuery.data
	const inboxHref =
		role === 'CANDIDATE' ? '/candidate/messages' : '/employer/messages'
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
								{detail.vacancyStatus==='PUBLISHED'&&<Link
									href={`/vacancies/${detail.vacancyId}`}
									className={buttonVariants({ variant: 'outline', size: 'sm' })}
									target='_blank'
									rel='noreferrer'
								>
									<span className='hidden sm:inline'>Вакансия</span>
									<ExternalLink aria-hidden='true' className='size-3' />
								</Link>}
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
												<Fragment key={message.id}>
													{showDate ? (
														<div className='flex justify-center py-1'>
															<time
																dateTime={message.createdAt}
																className='rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground'
															>
																{formatMessageDay(message.createdAt)}
															</time>
														</div>
													) : null}
													<div
														className={`flex ${ownMessage ? 'justify-end' : 'justify-start'}`}
													>
														<article
															id={`message-${message.id}`}
															className={`relative min-w-20 max-w-[85%] rounded-2xl px-4 pb-7 pt-3 sm:max-w-[70%] ${
																ownMessage
																	? 'rounded-br-md bg-primary text-primary-foreground'
																	: 'rounded-bl-md border bg-card text-card-foreground shadow-xs'
															}`}
														>
															{!ownMessage && getSenderName(message) ? (
																<p className='mb-1 text-xs font-medium opacity-75'>
																	{getSenderName(message)}
																</p>
															) : null}
															<p className='whitespace-pre-wrap wrap-break-word text-sm'>
																{message.body}
															</p>
															{message.replyTo ? (
																<button
																	type='button'
																	className='mb-2 block w-full rounded border border-current/20 px-2 py-1 text-left text-xs opacity-75'
																	onClick={() =>
																		document
																			.getElementById(
																				`message-${message.replyTo?.id}`,
																			)
																			?.scrollIntoView({
																				behavior: 'smooth',
																				block: 'center',
																			})
																	}
																>
																	<span className='font-medium'>
																		{getSenderName(message.replyTo) ||
																			'Сообщение'}
																	</span>
																	<span className='mt-0.5 block truncate'>
																		{message.replyTo.body}
																	</span>
																</button>
															) : null}
															{message.attachments?.length ? (
																<div className='mt-2 space-y-2'>
																	{message.attachments.map(attachment =>
																		attachment.mimeType.startsWith('image/') ||
																		/\.(png|jpe?g|webp)$/i.test(
																			attachment.originalName,
																		) ? (
																			<div
																				key={attachment.id}
																				className='relative w-80 max-w-full'
																			>
																				<Image
																					src={attachment.fileUrl}
																					alt={attachment.originalName}
																					width={400}
																					height={300}
																					className='block h-auto w-full rounded-lg'
																					loading='eager'
																					unoptimized
																				/>
																				<a
																					href={attachment.downloadUrl}
																					download={attachment.originalName}
																					aria-label={`Скачать ${attachment.originalName}`}
																					title={`Скачать ${attachment.originalName}`}
																					className='absolute bottom-2 right-2 inline-flex size-8 items-center justify-center rounded-full bg-background/95 text-foreground text-[0px] shadow-md transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
																				>
																					<Download
																						className='size-3'
																						aria-hidden='true'
																					/>
																				</a>
																			</div>
																		) : (
																			<a
																				key={attachment.id}
																				href={attachment.downloadUrl}
																				download={attachment.originalName}
																				className='flex items-center gap-2 rounded-lg border border-current/20 px-3 py-2 text-left underline-offset-2 hover:bg-black/5 hover:underline'
																			>
																				<FileText
																					className='size-5 shrink-0'
																					aria-hidden='true'
																				/>
																				<div className='min-w-0'>
																					<div className='block truncate text-xs font-medium'>
																						{attachment.originalName}
																					</div>
																					<span className='block text-[10px] opacity-70'>
																						{formatFileSize(
																							attachment.sizeBytes,
																						)}
																					</span>
																				</div>
																			</a>
																		),
																	)}
																</div>
															) : null}
															<button
																type='button'
																className='absolute right-2 top-2 rounded p-1 opacity-0 transition-opacity hover:bg-black/10 focus-visible:opacity-100 group-hover:opacity-100'
																aria-label='Ответить на сообщение'
																onClick={() => setReplyTo(message)}
															>
																<Reply className='size-3.5' />
															</button>
															<div className='absolute bottom-2 right-4 flex items-center gap-1 text-[10px] opacity-70'>
																<time dateTime={message.createdAt}>
																	{formatMessageDate(message.createdAt)}
																</time>
																{ownMessage ? (
																	message.readAt ? (
																		<CheckCheck className='w-4' />
																	) : (
																		<Check className='w-4' />
																	)
																) : null}
															</div>
														</article>
													</div>
												</Fragment>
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
					<form
						className={cn(
							'relative shrink-0 border-t sm:p-4',
							showTemplates ? 'p-1!' : 'p-3',
						)}
						onSubmit={event => {
							event.preventDefault()
							void handleSend()
						}}
					>
						{showTemplates && templatesOpen ? (
							<div className='absolute bottom-full left-3 right-3 z-20 mb-2 rounded-xl border bg-popover p-3 shadow-xl sm:max-w-sm'>
								<div className='max-h-48 overflow-y-auto'>
									{[
										...defaultMessageTemplates,
										...(templatesQuery.data ?? []),
									].map(template => (
										<button
											key={template.id}
											type='button'
											className='block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted'
											onClick={() => {
												setDraft(
													template.body.replaceAll(
														'{{vacancyTitle}}',
														detail?.vacancyTitle ?? '',
													),
												)
												setTemplatesOpen(false)
												draftTextareaRef.current?.focus()
											}}
										>
											{template.title}
										</button>
									))}
								</div>
								<Button
									type='button'
									variant='outline'
									size='sm'
									className='mt-2 w-full'
									disabled={!draft.trim()}
									onClick={async () => {
										const title = window.prompt('Название шаблона')
										if (!title?.trim() || !currentUserId) return
										try {
											await createMessageTemplate({
												title: title.trim(),
												body: draft,
											})
											void templatesQuery.refetch()
											setTemplatesOpen(false)
										} catch {
											toast.error('Не удалось сохранить шаблон')
										}
									}}
								>
									Сохранить новый шаблон
								</Button>
							</div>
						) : null}
						{attachments.length > 0 ? (
							<div className='mb-2 flex flex-wrap gap-2 text-xs'>
								{attachments.map(file => (
									<span
										key={`${file.name}-${file.size}`}
										className='flex max-w-full items-center gap-1 rounded border px-2 py-1'
									>
										<span className='max-w-48 truncate'>{file.name}</span>
										<span className='text-muted-foreground'>
											{formatFileSize(file.size)}
										</span>
										<button
											type='button'
											className='ml-1 rounded p-0.5 hover:bg-muted'
											aria-label={`Удалить файл ${file.name}`}
											onClick={() =>
												setAttachments(current =>
													current.filter(item => item !== file),
												)
											}
										>
											×
										</button>
									</span>
								))}
							</div>
						) : null}
						{replyTo ? (
							<div className='mb-2 flex items-center justify-between rounded-md border bg-muted/50 px-3 py-2 text-xs'>
								<span className='min-w-0 truncate'>
									Ответ на: {getSenderName(replyTo) || 'сообщение'} —{' '}
									{replyTo.body}
								</span>
								<Button
									type='button'
									variant='ghost'
									size='icon-sm'
									onClick={() => setReplyTo(null)}
									aria-label='Отменить ответ'
								>
									×
								</Button>
							</div>
						) : null}
						<div className='flex items-center gap-2'>
							<input
								ref={attachmentInputRef}
								type='file'
								multiple
								accept='.pdf,.docx,image/jpeg,image/png,image/webp'
								className='hidden'
								onChange={event => {
									const selected = Array.from(event.target.files ?? [])
									setAttachments(current => {
										const merged = [...current, ...selected]
										return merged
											.filter(
												(file, index, files) =>
													files.findIndex(
														item =>
															item.name === file.name &&
															item.size === file.size &&
															item.lastModified === file.lastModified,
													) === index,
											)
											.slice(0, 5)
									})
									event.currentTarget.value = ''
								}}
							/>
							<div className='flex flex-col gap-0.5'>
								<Button
									type='button'
									variant='ghost'
									size='icon'
									aria-label='Прикрепить файл'
									onClick={() => attachmentInputRef.current?.click()}
									disabled={sendMessage.isPending || !detail}
								>
									<Paperclip aria-hidden='true' />
								</Button>
								{showTemplates ? (
									<Button
										type='button'
										variant='ghost'
										size='icon'
										aria-label='Шаблоны сообщений'
										title='Шаблоны сообщений'
										aria-expanded={templatesOpen}
										onClick={() => setTemplatesOpen(value => !value)}
									>
										<FileText aria-hidden='true' />
									</Button>
								) : null}
							</div>
							<label className='sr-only' htmlFor='message-draft'>
								Текст сообщения
							</label>
							<textarea
								ref={draftTextareaRef}
								id='message-draft'
								className='min-h-11 max-h-36 min-w-0 flex-1 resize-none rounded-xl border bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50'
								placeholder='Напишите сообщение…'
								maxLength={5000}
								rows={1}
								value={draft}
								disabled={sendMessage.isPending || !detail}
								onChange={event => setDraft(event.currentTarget.value)}
								onKeyDown={event => {
									if (event.key === 'Enter' && !event.shiftKey) {
										event.preventDefault()
										void handleSend()
									}
								}}
							/>
							<Button
								type='submit'
								aria-label={
									retryRequest?.body === draft.trim()
										? 'Повторить отправку сообщения'
										: 'Отправить сообщение'
								}
								disabled={!draft.trim() || sendMessage.isPending || !detail}
							>
								<Send aria-hidden='true' />
								{showTemplates && <div>Отправить</div>}
							</Button>
						</div>
					</form>
				</CardContent>
			</Card>
		</main>
	)
}
