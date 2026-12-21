'use client'

import {
	ChevronLeft,
	ChevronRight,
	MessageSquare,
	Search,
	UserRound,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { authStore } from '@/features/auth/store'
import { normalizeApiError } from '@/lib/api/api-error'

import { useConversations, useMessageUnreadCount } from '../hooks'
import type { ConversationSummary } from '../types'
import { ConversationChatPage } from './conversation-chat-page'

interface MessagesInboxPageProps {
	role: 'CANDIDATE' | 'EMPLOYER'
}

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

function getLastMessagePreview(
	conversation: ConversationSummary,
	currentUserId: string | undefined,
): string {
	const message = conversation.lastMessage
	if (!message) return 'Сообщений пока нет'
	const senderName = [message.sender.firstName, message.sender.lastName]
		.filter(Boolean)
		.join(' ')
	const prefix =
		message.senderId === currentUserId
			? 'Вы: '
			: `${senderName || conversation.otherParticipant.displayName}: `
	return `${prefix}${message.body}`
}

function getConversationTitle(
	conversation: ConversationSummary,
	role: MessagesInboxPageProps['role'],
): string {
	return role === 'EMPLOYER'
		? conversation.otherParticipant.displayName
		: conversation.vacancyTitle
}

function getConversationSubtitle(
	conversation: ConversationSummary,
	role: MessagesInboxPageProps['role'],
): string {
	return role === 'EMPLOYER'
		? conversation.vacancyTitle
		: conversation.organizationName
}

function formatConversationDate(value: string): string {
	const date = new Date(value)
	const today = new Date()
	const sameDay = (left: Date, right: Date) =>
		left.getFullYear() === right.getFullYear() &&
		left.getMonth() === right.getMonth() &&
		left.getDate() === right.getDate()
	if (sameDay(date, today))
		return new Intl.DateTimeFormat('ru-RU', {
			hour: '2-digit',
			minute: '2-digit',
		}).format(date)
	const yesterday = new Date(today)
	yesterday.setDate(today.getDate() - 1)
	if (sameDay(date, yesterday)) return 'вчера'
	return new Intl.DateTimeFormat('ru-RU', {
		day: '2-digit',
		month: '2-digit',
	}).format(date)
}

export function MessagesInboxPage({ role }: MessagesInboxPageProps) {
	const currentUserId = authStore(state => state.user?.id)
	const [page, setPage] = useState(1)
	const [searchInput, setSearchInput] = useState('')
	const [search, setSearch] = useState('')
	const [unreadOnly, setUnreadOnly] = useState(false)
	const [selectedConversationId, setSelectedConversationId] = useState<
		string | null
	>(null)
	const params = {
		page,
		limit: 20,
		search: search.trim() || undefined,
		unreadOnly,
	}
	const conversationsQuery = useConversations(params)
	const unreadQuery = useMessageUnreadCount()
	const conversations = conversationsQuery.data
	const totalPages = conversations?.pagination.totalPages ?? 0
	const routePrefix = role === 'CANDIDATE' ? '/candidate' : '/employer'

	useEffect(() => {
		const timer = window.setTimeout(() => {
			setSearch(searchInput.trim())
			setPage(1)
		}, 350)
		return () => window.clearTimeout(timer)
	}, [searchInput])

	return (
		<main className='flex w-full flex-1 flex-col px-3 py-4 sm:px-6 sm:py-5'>
			<Card className='flex h-[calc(100dvh-9rem)] min-h-96 max-h-[60rem] w-full shrink-0 flex-col gap-0 overflow-hidden rounded-2xl border py-0 shadow-none'>
				<CardHeader className='shrink-0 border-b px-4 py-4 sm:px-6'>
					<div className='flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-6'>
						<CardTitle className='text-2xl font-bold tracking-tight'>Чаты</CardTitle>
						<div className='flex min-w-0 flex-1 flex-wrap items-center gap-2'>
							<div className='relative min-w-0 max-w-md flex-1 basis-44'>
								<Search className='pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground' />
								<Input
									value={searchInput}
									aria-label='Поиск по чатам' placeholder='Поиск по чатам'
									className='pl-8'
									onChange={event => {
										setSearchInput(event.target.value)
									}}
								/>
							</div>
							<Button
								type='button'
								aria-pressed={unreadOnly} variant={unreadOnly ? 'secondary' : 'outline'}
								size='sm'
								onClick={() => {
									setUnreadOnly(value => !value)
									setPage(1)
								}}
							>
								Непрочитанные
							</Button>
						</div>
						{unreadQuery.isError ? (
							<p className='mt-1 text-xs text-destructive'>
								Не удалось обновить счётчик сообщений.
							</p>
						) : null}
					</div>
				</CardHeader>
				<CardContent className='flex min-h-0 flex-1 flex-col gap-0 overflow-hidden px-0 py-0 lg:flex-row'>
					<div
						className={`${selectedConversationId ? 'hidden lg:flex' : 'flex'} min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:max-w-md lg:border-r`}
					>
						{conversationsQuery.isPending ? (
							<div
								className='min-h-0 flex-1 space-y-3 overflow-y-auto p-5'
								aria-label='Загружаем диалоги'
							>
								{Array.from({ length: 5 }, (_, index) => (
									<Skeleton key={index} className='h-20 w-full' />
								))}
							</div>
						) : conversationsQuery.isError ? (
							<div className='flex flex-1 flex-col items-center justify-center p-8 text-center'>
								<p role='alert' className='text-sm text-destructive'>
									{normalizeApiError(conversationsQuery.error).message}
								</p>
								<Button
									type='button'
									variant='outline'
									className='mt-3'
									onClick={() => void conversationsQuery.refetch()}
								>
									Повторить
								</Button>
							</div>
						) : conversations && conversations.items.length === 0 ? (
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
						) : (
							<ul className='min-h-0 flex-1 divide-y overflow-y-auto'>
								{conversations?.items.map(conversation => (
									<li key={conversation.id}>
										<Link
											href={`${routePrefix}/messages/${conversation.id}`}
											onClick={event => {
												event.preventDefault()
												setSelectedConversationId(conversation.id)
											}}
											aria-current={
												selectedConversationId === conversation.id
													? 'page'
													: undefined
											}
											className='flex min-w-0 items-center gap-4 px-4 py-4 outline-none transition-colors border-l-4 border-transparent hover:bg-muted/50 aria-[current=page]:border-primary aria-[current=page]:bg-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6'
										>
											<span className='flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground'>
												<UserRound aria-hidden='true' />
											</span>
											<span className='min-w-0 flex-1'>
												<span className='flex flex-wrap items-center gap-x-2 gap-y-1'>
													<span className='truncate font-semibold'>
														{getConversationTitle(conversation, role)}
													</span>
													<Badge variant='outline'>
														{applicationStatusLabels[
															conversation.applicationStatus
														] ?? conversation.applicationStatus}
													</Badge>
												</span>
												<span className='mt-1 block truncate text-sm text-muted-foreground'>
													{getConversationSubtitle(conversation, role)}
												</span>
												<span className='mt-1 block truncate text-sm text-muted-foreground'>
													{getLastMessagePreview(conversation, currentUserId)}
												</span>
											</span>
											<span className='flex shrink-0 flex-col items-end gap-2 text-right'>
												<time
													className='whitespace-nowrap text-[10px] text-muted-foreground sm:text-xs'
													dateTime={
														conversation.lastMessage?.createdAt ??
														conversation.updatedAt
													}
												>
													{formatConversationDate(
														conversation.lastMessage?.createdAt ??
															conversation.updatedAt,
													)}
												</time>
												{conversation.unreadCount > 0 ? (
													<Badge>{conversation.unreadCount}</Badge>
												) : null}
											</span>
											{conversation.unreadCount > 0 ? (
												<Badge className='sm:hidden'>
													{conversation.unreadCount}
												</Badge>
											) : null}
										</Link>
									</li>
								))}
							</ul>
						)}
						{conversations && totalPages > 1 ? (
							<div className='flex items-center justify-between border-t px-4 py-3'>
								<span className='text-sm text-muted-foreground'>
									Страница {page} из {totalPages}
								</span>
								<div className='flex gap-2'>
									<Button
										type='button'
										variant='outline'
										size='icon-sm'
										aria-label='Предыдущая страница диалогов'
										disabled={page <= 1 || conversationsQuery.isFetching}
										onClick={() => setPage(value => Math.max(1, value - 1))}
									>
										<ChevronLeft aria-hidden='true' />
									</Button>
									<Button
										type='button'
										variant='outline'
										size='icon-sm'
										aria-label='Следующая страница диалогов'
										disabled={
											page >= totalPages || conversationsQuery.isFetching
										}
										onClick={() =>
											setPage(value => Math.min(totalPages, value + 1))
										}
									>
										<ChevronRight aria-hidden='true' />
									</Button>
								</div>
							</div>
						) : null}
					</div>
					<section
						className={`${selectedConversationId ? 'flex' : 'hidden lg:flex'} min-h-0 min-w-0 flex-1 flex-col`}
					>
						{selectedConversationId ? (
							<ConversationChatPage
								conversationId={selectedConversationId}
								role={role}
								embedded
								onBack={() => setSelectedConversationId(null)}
							/>
						) : (
							<div className='flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground'>
								Выберите диалог, чтобы открыть переписку
							</div>
						)}
					</section>
				</CardContent>
			</Card>
		</main>
	)
}
