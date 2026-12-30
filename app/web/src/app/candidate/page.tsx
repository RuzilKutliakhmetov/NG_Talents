import { AuthGuard } from "@features/auth/components";
import { CandidateHomePage } from "@features/applications/pages";

export default function CandidatePage() {
  return (
    <AuthGuard requiredRole="CANDIDATE">
      <CandidateHomePage />
    </AuthGuard>
  );
}
