import { MessagesInboxPage } from "@features/messages/components";

export const instant = false;

export default function EmployerMessagesRoute() {
  return <MessagesInboxPage role="EMPLOYER" />;
}
