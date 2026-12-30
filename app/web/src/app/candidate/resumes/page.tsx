import { AuthGuard } from "@features/auth/components";
import { CandidateResumesPage } from "@features/candidate/pages";

export default function CandidateResumesRoute() {
  return (
    <AuthGuard requiredRole="CANDIDATE">
      <CandidateResumesPage />
    </AuthGuard>
  );
}
