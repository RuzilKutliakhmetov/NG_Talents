import { AuthGuard } from "@features/auth/components";
import { MessagesInboxPage } from "@features/messages/components";

export default function CandidateMessagesRoute() {
  return (
    <AuthGuard requiredRole="CANDIDATE">
      <MessagesInboxPage role="CANDIDATE" />
    </AuthGuard>
  );
}
