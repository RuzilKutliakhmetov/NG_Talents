'use client'

import { authStore } from '@features/auth/store'
import type { MessagingRole } from '@/types/messages.interface'
import { messagesPath } from '@features/messages/helpers'
import { usePathname } from 'next/navigation'
import { AuthenticatedMessagesWidget } from './AuthenticatedMessagesWidget'

export function MessagesWidget({ role: widgetRole }: { role: MessagingRole }) {
	const status = authStore(state => state.status)
	const userId = authStore(state => state.user?.id ?? null)
	const role = authStore(state => state.user?.role)
	const pathname = usePathname()
	const isAllowedRole = status === 'authenticated' && role === widgetRole

	if (!isAllowedRole || pathname.startsWith(messagesPath(widgetRole)))
		return null

	return <AuthenticatedMessagesWidget key={userId} role={widgetRole} />
}
