import { AuthGuard } from "@features/auth/components";
import { ResumeEditorPage } from "@features/candidate/pages";

export default function NewResumeRoute() {
  return (
    <AuthGuard requiredRole="CANDIDATE">
      <ResumeEditorPage />
    </AuthGuard>
  );
}
