"use client";

import { Maximize2, MessageSquare, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authStore } from "@/features/auth/store";
import { normalizeApiError } from "@/lib/api/api-error";
import { cn } from "cn";

import { useConversations, useMessageUnreadCount } from "../hooks";
import type { ConversationSummary } from "../types";
import { ConversationChatPage } from "./conversation-chat-page";

function lastMessagePreview(conversation: ConversationSummary): string {
  const message = conversation.lastMessage;
  if (!message) return "Сообщений пока нет";
  const senderName = [message.sender.firstName, message.sender.lastName]
    .filter(Boolean)
    .join(" ");
  const sender =
    message.sender.role === "CANDIDATE"
      ? "Вы"
      : senderName || conversation.otherParticipant.displayName;
  return `${sender}: ${message.body}`;
}

function getConversationTitle(
  conversation: ConversationSummary,
  role: "CANDIDATE" | "EMPLOYER",
): string {
  return role === "EMPLOYER"
    ? conversation.otherParticipant.displayName
    : conversation.vacancyTitle;
}

function getConversationSubtitle(
  conversation: ConversationSummary,
  role: "CANDIDATE" | "EMPLOYER",
): string {
  return role === "EMPLOYER"
    ? conversation.vacancyTitle
    : conversation.organizationName;
}

function formatConversationDate(value: string): string {
  const date = new Date(value);
  const today = new Date();
  const sameDay = (left: Date, right: Date) =>
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate();
  if (sameDay(date, today))
    return new Intl.DateTimeFormat("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (sameDay(date, yesterday)) return "вчера";
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

export function CandidateMessagesWidget() {
  return <MessagesWidget role="CANDIDATE" />;
}

export function EmployerMessagesWidget() {
  return <MessagesWidget role="EMPLOYER" />;
}

function MessagesWidget({
  role: widgetRole,
}: {
  role: "CANDIDATE" | "EMPLOYER";
}) {
  const status = authStore((state) => state.status);
  const userId = authStore((state) => state.user?.id ?? null);
  const role = authStore((state) => state.user?.role);
  const pathname = usePathname();
  const isAllowedRole = status === "authenticated" && role === widgetRole;
  const messagesPath =
    widgetRole === "CANDIDATE" ? "/candidate/messages" : "/employer/messages";

  if (!isAllowedRole || pathname.startsWith(messagesPath)) return null;

  return <AuthenticatedMessagesWidget key={userId} role={widgetRole} />;
}

function AuthenticatedMessagesWidget({
  role,
}: {
  role: "CANDIDATE" | "EMPLOYER";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);
  const conversationsQuery = useConversations({ page: 1, limit: 8 });
  const unreadQuery = useMessageUnreadCount();
  const unreadCount = unreadQuery.data ?? 0;

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) openButtonRef.current?.focus();
      wasOpenRef.current = false;
      return;
    }

    wasOpenRef.current = true;
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const closePanel = () => {
    setIsOpen(false);
  };

  return (
    <aside className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      <section
        id="candidate-messages-panel"
        aria-labelledby="candidate-messages-title"
        hidden={!isOpen}
        className={cn(
          "h-[min(34rem,calc(100dvh-6rem))] min-h-[min(34rem,calc(100dvh-6rem))] w-[calc(100vw-2rem)] shrink-0 flex-col overflow-hidden rounded-xl border bg-background shadow-xl sm:w-96",
          isOpen ? "flex" : "hidden",
        )}
      >
        <header className="flex items-center justify-between border-b px-4 py-3">
          <div className="min-w-0">
            <h2 id="candidate-messages-title" className="font-semibold">
              Чаты
            </h2>
            {unreadQuery.isError ? (
              <p role="alert" className="text-xs text-destructive">
                Не удалось обновить счётчик непрочитанных.
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-1">
            <Link
              href={
                role === "CANDIDATE"
                  ? "/candidate/messages"
                  : "/employer/messages"
              }
              onClick={closePanel}
              className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
              aria-label="Открыть все сообщения"
              title="Открыть все сообщения"
            >
              <Maximize2 aria-hidden="true" />
            </Link>
            <Button
              ref={closeButtonRef}
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Закрыть сообщения"
              onClick={closePanel}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        </header>

        <div
          className={cn(
            "min-h-0 flex-1",
            selectedConversationId
              ? "flex overflow-hidden"
              : "overflow-y-auto overscroll-contain",
          )}
        >
          {selectedConversationId ? (
            <ConversationChatPage
              key={selectedConversationId}
              conversationId={selectedConversationId}
              role={role}
              embedded
              inWidget
              onBack={() => setSelectedConversationId(null)}
            />
          ) : conversationsQuery.isPending ? (
            <div className="space-y-3 p-4" aria-label="Загружаем диалоги">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-16 w-full" />
              ))}
            </div>
          ) : conversationsQuery.isError ? (
            <div className="p-5 text-center">
              <p role="alert" className="text-sm text-destructive">
                {normalizeApiError(conversationsQuery.error).message}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => void conversationsQuery.refetch()}
              >
                Повторить
              </Button>
            </div>
          ) : conversationsQuery.data.items.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">
              Диалогов пока нет
            </p>
          ) : (
            <ul className="divide-y">
              {conversationsQuery.data.items.map((conversation) => (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedConversationId(conversation.id)}
                    className="flex w-full min-w-0 items-start gap-3 px-4 py-3 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <span className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                      <UserRound aria-hidden="true" className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {getConversationTitle(conversation, role)}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {getConversationSubtitle(conversation, role)}
                      </span>
                      <span className="mt-1 block truncate text-xs">
                        {lastMessagePreview(conversation)}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1 text-right">
                      <time
                        dateTime={
                          conversation.lastMessage?.createdAt ??
                          conversation.updatedAt
                        }
                        className="whitespace-nowrap text-[10px] text-muted-foreground"
                      >
                        {formatConversationDate(
                          conversation.lastMessage?.createdAt ??
                            conversation.updatedAt,
                        )}
                      </time>
                      {conversation.unreadCount > 0 ? (
                        <Badge className="shrink-0">
                          {conversation.unreadCount > 99
                            ? "99+"
                            : conversation.unreadCount}
                        </Badge>
                      ) : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {!isOpen ? (
        <Button
          ref={openButtonRef}
          type="button"
          aria-label={
            unreadCount > 0
              ? `Открыть сообщения, непрочитанных: ${unreadCount}`
              : "Открыть сообщения"
          }
          aria-expanded={false}
          aria-controls="candidate-messages-panel"
          className={cn(
            "relative h-12 rounded-full px-4 shadow-lg",
            unreadCount > 0 && "ring-2 ring-primary ring-offset-2",
          )}
          onClick={() => setIsOpen(true)}
        >
          <MessageSquare aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Чаты</span>
          {unreadCount > 0 ? (
            <Badge className="absolute -right-2 -top-2 min-w-5 justify-center rounded-full px-1">
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          ) : null}
        </Button>
      ) : null}
    </aside>
  );
}
