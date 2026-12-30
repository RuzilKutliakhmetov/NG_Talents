'use client'

import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import type { MessagingRole } from '@/types/messages.interface'
import { ChatPage } from '@features/messages/components/chat'
import {
	useConversations,
	useMessageUnreadCount,
} from '@features/messages/hooks'
import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ChatList } from './ChatList'
import { ChatPagination } from './ChatPagination'

export function MessagesInboxPage({ role }: { role: MessagingRole }) {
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
		search: search || undefined,
		unreadOnly,
	}
	const conversationsQuery = useConversations(params)
	const unreadQuery = useMessageUnreadCount()
	const conversations = conversationsQuery.data
	const totalPages = conversations?.pagination.totalPages ?? 0

	useEffect(() => {
		const timer = window.setTimeout(() => {
			setSearch(searchInput.trim())
			setPage(1)
		}, 350)
		return () => window.clearTimeout(timer)
	}, [searchInput])

	return (
		<main className='flex w-full flex-1 flex-col px-3 py-4 sm:px-6 sm:py-5'>
			<Card className='flex h-[calc(100dvh-9rem)] min-h-96 max-h-240 w-full shrink-0 flex-col gap-0 overflow-hidden rounded-2xl border py-0 shadow-none'>
				<CardHeader className='shrink-0 border-b px-4 py-4 sm:px-6'>
					<div className='flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-6'>
						<CardTitle className='text-2xl font-bold tracking-tight'>
							Чаты
						</CardTitle>
						<div className='flex min-w-0 flex-1 flex-wrap items-center gap-2'>
							<div className='relative min-w-0 max-w-md flex-1 basis-44'>
								<Search className='pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground' />
								<Input
									value={searchInput}
									aria-label='Поиск по чатам'
									placeholder='Поиск по чатам'
									className='pl-8'
									onChange={event => {
										setSearchInput(event.target.value)
									}}
								/>
							</div>
							<Button
								type='button'
								aria-pressed={unreadOnly}
								variant={unreadOnly ? 'secondary' : 'outline'}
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
						<ChatList
							query={conversationsQuery}
							role={role}
							selectedId={selectedConversationId}
							onSelect={setSelectedConversationId}
						/>
						{totalPages > 1 ? (
							<ChatPagination
								page={page}
								totalPages={totalPages}
								isFetching={conversationsQuery.isFetching}
								onPageChange={setPage}
							/>
						) : null}
					</div>
					<section
						className={`${selectedConversationId ? 'flex' : 'hidden lg:flex'} min-h-0 min-w-0 flex-1 flex-col`}
					>
						{selectedConversationId ? (
							<ChatPage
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
