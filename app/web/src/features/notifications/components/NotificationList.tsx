'use client'

import type { Notification } from '@/types/notifications.interface'
import { Bell } from 'lucide-react'
import {
	NotificationItem,
	type NotificationItemProps,
} from './NotificationItem'
interface NotificationListProps extends Omit<
	NotificationItemProps,
	'notification'
> {
	items: Notification[]
}
export function NotificationList({
	items,
	...itemProps
}: NotificationListProps) {
	if (items.length === 0) {
		return (
			<div className='flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground'>
				<Bell aria-hidden='true' className='size-8 opacity-50' />
				<p>Уведомлений пока нет.</p>
			</div>
		)
	}

	return (
		<ul className='divide-y'>
			{items.map(notification => (
				<NotificationItem
					key={notification.id}
					notification={notification}
					{...itemProps}
				/>
			))}
		</ul>
	)
}
