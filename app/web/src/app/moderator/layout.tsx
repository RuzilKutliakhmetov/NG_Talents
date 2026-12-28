import { Suspense } from "react";
import { ModeratorWorkspace } from "@/features/moderation/components/moderator-workspace";
import type { ReactNode } from "react";

import { AuthGuard } from "@/features/auth/components/auth-guard";

const MODERATION_ROLES = ["ADMIN", "MODERATOR"] as const;

export default function ModeratorLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard allowedRoles={MODERATION_ROLES}>
      <Suspense fallback={<p>Загрузка кабинета…</p>}>
        <ModeratorWorkspace>{children}</ModeratorWorkspace>
      </Suspense>
    </AuthGuard>
  );
}
