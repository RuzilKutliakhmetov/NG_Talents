import { AuthGuard } from "@features/auth/components";
import { CandidateApplicationsPage } from "@features/applications/pages";

export const instant = false;

export default function CandidateInvitationsRoute() {
  return (
    <AuthGuard requiredRole="CANDIDATE">
      <CandidateApplicationsPage invitationsOnly />
    </AuthGuard>
  );
}
