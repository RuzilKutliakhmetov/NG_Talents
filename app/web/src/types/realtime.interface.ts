export interface CountPayload {
	count: number
}

export interface NewMessagePayload {
	conversationId: string
	message: { id: string }
}

export interface MessageReadPayload {
	conversationId: string
	readerId: string
	updated: number
}
