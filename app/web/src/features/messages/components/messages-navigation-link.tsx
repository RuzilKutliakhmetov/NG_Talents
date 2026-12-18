"use client";

import { MessageSquare } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { useMessageUnreadCount } from "@/features/messages/hooks";

interface MessagesNavigationLinkProps {
  href: string;
}

export function MessagesNavigationLink({ href }: MessagesNavigationLinkProps) {
  const unreadQuery = useMessageUnreadCount();
  const count = unreadQuery.data ?? 0;

  return (
    <Link
      href={href}
      aria-label={count > 0 ? `Сообщения, непрочитанных: ${count}` : "Чаты"}
      className={buttonVariants({
        variant: "ghost",
        size: "icon",
        className: "relative",
      })}
    >
      <MessageSquare aria-hidden="true" />

      {count > 0 ? (
        <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-destructive px-1 text-center text-[10px] leading-5 text-destructive-foreground">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
