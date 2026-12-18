import { MessagesInboxPage } from "@/features/messages/components/messages-inbox-page";

export const instant = false;

export default function EmployerMessagesRoute() {
  return <MessagesInboxPage role="EMPLOYER" />;
}
