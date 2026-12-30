'use client'

import { normalizeApiError } from '@/api/api-error'
import { Button, buttonVariants } from '@/components/ui/Button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
} from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import {
	NotificationList,
	NotificationPagination,
} from '@features/notifications/components'
import {
	useNotificationActions,
	useNotificationUnreadCount,
	useNotifications,
} from '@features/notifications/hooks'
import { CheckCheck, Settings2 } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

export function NotificationsPage() {
	const [page, setPage] = useState(1)
	const [unreadOnly, setUnreadOnly] = useState(false)
	const params = { page, limit: 20, unreadOnly }
	const listQuery = useNotifications(params)
	const countQuery = useNotificationUnreadCount()
	function backIfLastItem() {
		if (listQuery.data?.items.length === 1 && page > 1)
			setPage(current => Math.max(1, current - 1))
	}
	const { listProps, markAllAsRead, isMarkingAll } = useNotificationActions({
		onRead: unreadOnly ? backIfLastItem : undefined,
		onDelete: backIfLastItem,
		onReadAll: () => {
			if (unreadOnly) setPage(1)
		},
	})
	const count = countQuery.data ?? 0

	return (
		<main className='mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6'>
			<Card>
				<CardHeader className='gap-4 border-b sm:flex-row sm:items-center sm:justify-between'>
					<div>
						<h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
							Уведомления
						</h1>
						<CardDescription className='mt-1'>
							Непрочитанных: {count}
						</CardDescription>
						{countQuery.isError ? (
							<p className='mt-1 text-xs text-destructive'>
								Не удалось обновить счётчик уведомлений.
							</p>
						) : null}
					</div>
					<div className='flex flex-wrap gap-2'>
						<Link
							href='/notifications/preferences'
							className={buttonVariants({ variant: 'outline', size: 'sm' })}
						>
							<Settings2 aria-hidden='true' />
							Настройки
						</Link>
						<Button
							type='button'
							variant='secondary'
							size='sm'
							disabled={count === 0 || isMarkingAll}
							onClick={() => void markAllAsRead()}
						>
							<CheckCheck aria-hidden='true' />
							Прочитать все
						</Button>
					</div>
				</CardHeader>
				<CardContent className='gap-0 px-0 py-0'>
					<div className='flex flex-wrap gap-2 border-b bg-muted/40 px-4 py-3'>
						<Button
							type='button'
							size='sm'
							variant={!unreadOnly ? 'secondary' : 'ghost'}
							aria-pressed={!unreadOnly}
							onClick={() => {
								setPage(1)
								setUnreadOnly(false)
							}}
						>
							Все
						</Button>
						<Button
							type='button'
							size='sm'
							variant={unreadOnly ? 'secondary' : 'ghost'}
							aria-pressed={unreadOnly}
							onClick={() => {
								setPage(1)
								setUnreadOnly(true)
							}}
						>
							Непрочитанные
						</Button>
					</div>
					{listQuery.isPending ? (
						<div className='space-y-4 p-5' aria-label='Загружаем уведомления'>
							{Array.from({ length: 4 }, (_, index) => (
								<div key={index} className='space-y-2'>
									<Skeleton className='h-4 w-1/3' />
									<Skeleton className='h-4 w-full' />
									<Skeleton className='h-3 w-1/4' />
								</div>
							))}
						</div>
					) : listQuery.isError ? (
						<div className='p-8 text-center'>
							<p role='alert' className='text-sm text-destructive'>
								{normalizeApiError(listQuery.error).message}
							</p>
							<Button
								type='button'
								variant='outline'
								className='mt-3'
								onClick={() => void listQuery.refetch()}
							>
								Повторить
							</Button>
						</div>
					) : (
						<NotificationList items={listQuery.data.items} {...listProps} />
					)}
					{listQuery.data ? (
						<NotificationPagination
							page={page}
							pagination={listQuery.data.pagination}
							isFetching={listQuery.isFetching}
							onPageChange={setPage}
						/>
					) : null}
				</CardContent>
			</Card>
		</main>
	)
}
