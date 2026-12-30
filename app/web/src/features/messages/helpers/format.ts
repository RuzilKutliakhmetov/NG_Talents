import type {
	ConversationMessage,
	MessagingRole,
} from '@/types/messages.interface'

export function messagesPath(role: MessagingRole) {
	return role === 'CANDIDATE' ? '/candidate/messages' : '/employer/messages'
}

export function formatUnreadCount(count: number) {
	return count > 99 ? '99+' : count
}
const time = new Intl.DateTimeFormat('ru-RU', {
	hour: '2-digit',
	minute: '2-digit',
})
const shortDate = new Intl.DateTimeFormat('ru-RU', {
	day: '2-digit',
	month: '2-digit',
})
const longDate = new Intl.DateTimeFormat('ru-RU', {
	day: 'numeric',
	month: 'long',
})
export function formatMessageDate(value: string) {
	return time.format(new Date(value))
}

export function formatConversationDate(value: string) {
	const date = new Date(value),
		now = new Date()
	if (isSameLocalDay(date, now)) return time.format(date)
	return isYesterday(date, now) ? 'вчера' : shortDate.format(date)
}

export function isSameLocalDay(left: Date, right: Date): boolean {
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

export function formatMessageDay(value: string): string {
	const date = new Date(value)
	const now = new Date()
	if (isSameLocalDay(date, now)) return 'Сегодня'
	if (isYesterday(date, now)) return 'Вчера'
	return longDate.format(date)
}

export function formatLastActiveAt(value: string | null | undefined): string {
	if (!value) return 'Время последней активности неизвестно'
	const lastActiveAt = new Date(value)
	if (Number.isNaN(lastActiveAt.getTime())) {
		return 'Время последней активности неизвестно'
	}

	const now = new Date()
	if (isSameLocalDay(lastActiveAt, now)) {
		return time.format(lastActiveAt)
	}
	if (isYesterday(lastActiveAt, now)) return 'Вчера'

	return 'Был онлайн недавно'
}

export function getSenderName(
	message: Pick<ConversationMessage, 'sender'>,
): string {
	return [message.sender.firstName, message.sender.lastName]
		.filter(Boolean)
		.join(' ')
}

export function formatFileSize(size: number): string {
	if (size < 1024) return `${size} Б`
	if (size < 1024 * 1024) return `${Math.round(size / 1024)} КБ`
	return `${(size / (1024 * 1024)).toFixed(1)} МБ`
}
