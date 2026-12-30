'use client'

import { Button } from '@/components/ui/Button'
import type { Notification } from '@/types/notifications.interface'
import { formatNotificationDate } from '@features/notifications/helpers'
import { Check, Trash2 } from 'lucide-react'

export interface NotificationItemProps {
	notification: Notification
	compact?: boolean
	deletingId?: string | null
	onOpen: (notification: Notification) => void
	onMarkRead: (notification: Notification) => void
	onDelete: (notification: Notification) => void
}

export function NotificationItem({
	notification,
	compact,
	deletingId,
	onOpen,
	onMarkRead,
	onDelete,
}: NotificationItemProps) {
	return (
		<li
			className={`flex gap-3 border-l-4 px-4 py-5 transition-colors hover:bg-muted/60 sm:px-6 ${
				notification.readAt
					? 'border-l-transparent bg-background'
					: 'border-l-primary bg-secondary/60'
			}`}
		>
			<button
				type='button'
				className='min-w-0 flex-1 text-left outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring'
				onClick={() => onOpen(notification)}
				aria-label={`Открыть уведомление: ${notification.title}`}
			>
				<span className='flex items-start gap-2'>
					<span className='min-w-0 flex-1'>
						<span className='flex items-center gap-2'>
							<span className='line-clamp-2 font-semibold wrap-anywhere'>
								{notification.title}
							</span>
							{!notification.readAt ? (
								<span
									aria-label='Непрочитано'
									className='size-2 shrink-0 rounded-full bg-primary'
								/>
							) : null}
						</span>
						<span className='mt-1 block whitespace-pre-wrap wrap-break-word text-sm text-muted-foreground'>
							{notification.message}
						</span>
						<time
							className='mt-2 block text-xs text-muted-foreground'
							dateTime={notification.createdAt}
						>
							{formatNotificationDate(notification.createdAt)}
						</time>
					</span>
				</span>
			</button>
			<div className='flex shrink-0 flex-col gap-1'>
				{!notification.readAt && !compact ? (
					<Button
						type='button'
						variant='ghost'
						size='icon-sm'
						aria-label='Отметить прочитанным'
						title='Отметить прочитанным'
						onClick={() => onMarkRead(notification)}
					>
						<Check aria-hidden='true' />
					</Button>
				) : null}
				<Button
					type='button'
					variant='ghost'
					size='icon-sm'
					aria-label='Удалить уведомление'
					title='Удалить уведомление'
					disabled={deletingId === notification.id}
					onClick={() => onDelete(notification)}
				>
					<Trash2 aria-hidden='true' />
				</Button>
			</div>
		</li>
	)
}
