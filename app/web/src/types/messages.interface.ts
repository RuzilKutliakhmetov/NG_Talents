import type { ApplicationStatus } from '@/types/applications.interface'
import type { VacancyStatus } from '@/types/vacancies.interface'
import type { UserRole } from '@/types/auth.interface'

export interface MessageTemplate {
	id: string
	title: string
	body: string
}

export interface MessageSender {
	id: string
	firstName: string | null
	lastName: string | null
	role: 'CANDIDATE' | 'EMPLOYER'
}

export interface ConversationMessage {
	id: string
	conversationId: string
	body: string
	senderId: string
	sender: MessageSender
	readAt: string | null
	createdAt: string
	replyTo: {
		id: string
		body: string
		sender: MessageSender
	} | null
	attachments: {
		id: string
		originalName: string
		mimeType: string
		sizeBytes: number
		fileUrl: string
		downloadUrl: string
	}[]
}

export interface ConversationSummary {
	id: string
	applicationId: string
	applicationStatus: ApplicationStatus
	vacancyId: string
	vacancyTitle: string
	organizationName: string
	otherParticipant: {
		id: string
		displayName: string
		role: 'CANDIDATE' | 'EMPLOYER'
		logoUrl?: string | null
		isOnline?: boolean
		lastActiveAt?: string | null
	}
	vacancyStatus: VacancyStatus
	lastMessage: ConversationMessage | null
	unreadCount: number
	updatedAt: string
}

export type ConversationDetail = Omit<
	ConversationSummary,
	'lastMessage' | 'unreadCount' | 'updatedAt'
>

export interface PaginatedPage<T> {
	items: T[]
	pagination: {
		page: number
		limit: number
		total: number
		totalPages: number
	}
}

export type ConversationPage = PaginatedPage<ConversationSummary>

export type MessagePage = PaginatedPage<ConversationMessage>

export interface ConversationListParams {
	page: number
	limit: number
	search?: string
	unreadOnly?: boolean
}

export interface SendMessageInput {
	body: string
	clientMessageId: string
	replyToId?: string
}

export type MessagingRole = Extract<UserRole, 'CANDIDATE' | 'EMPLOYER'>
