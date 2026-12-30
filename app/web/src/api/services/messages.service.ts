import type {
	MessageTemplate,
	ConversationDetail,
	ConversationListParams,
	ConversationMessage,
	ConversationPage,
	MessagePage,
	SendMessageInput,
} from '@/types/messages.interface'
import { axiosWithAuth } from '@/api/api.interceptors'
import { API_URL } from '@/config/api.config'

class MessagesService {
	public async getConversations(
		params: ConversationListParams,
	): Promise<ConversationPage> {
		const { data } = await axiosWithAuth<ConversationPage>({
			url: API_URL.messages('/conversations'),
			method: 'GET',
			params,
		})
		return data
	}

	public async getConversation(id: string): Promise<ConversationDetail> {
		const { data } = await axiosWithAuth<ConversationDetail>({
			url: API_URL.messages(`/conversations/${encodeURIComponent(id)}`),
			method: 'GET',
		})
		return data
	}

	public async getConversationMessages(
		id: string,
		page: number,
		limit: number,
	): Promise<MessagePage> {
		const { data } = await axiosWithAuth<MessagePage>({
			url: API_URL.messages(
				`/conversations/${encodeURIComponent(id)}/messages`,
			),
			method: 'GET',
			params: { page, limit },
		})
		return data
	}

	public async sendConversationMessage(
		id: string,
		input: SendMessageInput,
		files: File[] = [],
	): Promise<ConversationMessage> {
		const formData = new FormData()
		formData.append('body', input.body)
		formData.append('clientMessageId', input.clientMessageId)
		if (input.replyToId) formData.append('replyToId', input.replyToId)
		files.forEach((file) => formData.append('files', file))
		const { data } = await axiosWithAuth<ConversationMessage>({
			url: API_URL.messages(
				`/conversations/${encodeURIComponent(id)}/messages`,
			),
			method: 'POST',
			data: formData,
		})
		return data
	}

	public async getMessageUnreadCount(): Promise<number> {
		const { data } = await axiosWithAuth<{ count: number }>({
			url: API_URL.messages('/unread-count'),
			method: 'GET',
		})
		return data.count
	}

	public async getMessageTemplates(): Promise<MessageTemplate[]> {
		const { data } = await axiosWithAuth<MessageTemplate[]>({
			url: API_URL.messages('/templates'),
			method: 'GET',
		})
		return data
	}

	public async createMessageTemplate(input: Omit<MessageTemplate, 'id'>) {
		const { data } = await axiosWithAuth<MessageTemplate>({
			url: API_URL.messages('/templates'),
			method: 'POST',
			data: input,
		})
		return data
	}

	public async markConversationRead(
		id: string,
	): Promise<{ updated: number; unreadCount: number }> {
		const { data } = await axiosWithAuth<{
			updated: number
			unreadCount: number
		}>({
			url: API_URL.messages(`/conversations/${encodeURIComponent(id)}/read`),
			method: 'POST',
		})
		return data
	}
}

export const messagesService = new MessagesService()
