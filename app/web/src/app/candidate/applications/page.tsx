import { AuthGuard } from "@features/auth/components";
import { CandidateApplicationsPage } from "@features/applications/pages";

export const instant = false;

export default function CandidateApplicationsRoute() {
  return (
    <AuthGuard requiredRole="CANDIDATE">
      <CandidateApplicationsPage />
    </AuthGuard>
  );
}
