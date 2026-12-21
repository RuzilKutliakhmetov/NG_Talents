"use client";

import { WorkspaceHeader } from "@/components/workspace-header";
import { authStore } from "@/features/auth/store";

export function CandidateNavigation() {
  const visible = authStore(state =>
    state.status === "authenticated" && state.user?.role === "CANDIDATE"
  );
  return visible ? <WorkspaceHeader role="candidate" /> : null;
}
