import { apiClient } from "@/lib/api/client";

import type {
  ConversationDetail,
  ConversationListParams,
  ConversationPage,
  ConversationMessage,
  MessagePage,
  SendMessageInput,
} from "./types";

export async function getConversations(
  params: ConversationListParams,
): Promise<ConversationPage> {
  const { data } = await apiClient.get<ConversationPage>(
    "/messages/conversations",
    { params },
  );
  return data;
}

export async function getConversation(id: string): Promise<ConversationDetail> {
  const { data } = await apiClient.get<ConversationDetail>(
    `/messages/conversations/${encodeURIComponent(id)}`,
  );
  return data;
}

export async function getConversationMessages(
  id: string,
  page: number,
  limit: number,
): Promise<MessagePage> {
  const { data } = await apiClient.get<MessagePage>(
    `/messages/conversations/${encodeURIComponent(id)}/messages`,
    { params: { page, limit } },
  );
  return data;
}

export async function sendConversationMessage(
  id: string,
  input: SendMessageInput,
  files: File[] = [],
): Promise<ConversationMessage> {
  const formData = new FormData();
  formData.append("body", input.body);
  formData.append("clientMessageId", input.clientMessageId);
  if (input.replyToId) formData.append("replyToId", input.replyToId);
  files.forEach((file) => formData.append("files", file));
  const { data } = await apiClient.post<ConversationMessage>(
    `/messages/conversations/${encodeURIComponent(id)}/messages`,
    formData,
  );
  return data;
}

export async function getMessageUnreadCount(): Promise<number> {
  const { data } = await apiClient.get<{ count: number }>(
    "/messages/unread-count",
  );
  return data.count;
}

export interface MessageTemplate {
  id: string;
  title: string;
  body: string;
}

export async function getMessageTemplates(): Promise<MessageTemplate[]> {
  const { data } = await apiClient.get<MessageTemplate[]>(
    "/messages/templates",
  );
  return data;
}

export async function createMessageTemplate(
  input: Omit<MessageTemplate, "id">,
) {
  const { data } = await apiClient.post<MessageTemplate>(
    "/messages/templates",
    input,
  );
  return data;
}

export async function markConversationRead(
  id: string,
): Promise<{ updated: number; unreadCount: number }> {
  const { data } = await apiClient.post<{
    updated: number;
    unreadCount: number;
  }>(`/messages/conversations/${encodeURIComponent(id)}/read`);
  return data;
}
