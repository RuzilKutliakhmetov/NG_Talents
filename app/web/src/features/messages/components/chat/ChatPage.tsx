'use client'

import { useCurrentUserId } from '@features/messages/hooks'
import { Chat, type ChatPageProps } from './Chat'

export function ChatPage(props: ChatPageProps) {
	const userId = useCurrentUserId()
	return (
		<Chat key={JSON.stringify([userId, props.conversationId])} {...props} />
	)
}
