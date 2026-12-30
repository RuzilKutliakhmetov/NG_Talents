import { CandidateProfilePage } from "@features/candidate/pages";
import { AuthGuard } from "@features/auth/components";

export default function CandidateProfileRoute() {
  return (
    <AuthGuard requiredRole="CANDIDATE">
      <CandidateProfilePage />
    </AuthGuard>
  );
}
