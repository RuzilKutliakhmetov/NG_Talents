"use client";
import { Suspense, type ReactNode } from "react";
import { WorkspaceHeader } from "@/components/workspace-header";
import { authStore } from "@/features/auth/store";
import { ModeratorNavigation } from "@/features/moderation/components/moderator-navigation";
export default function NotificationsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const role = authStore((s) => s.user?.role);
  const workspace =
    role === "CANDIDATE"
      ? "candidate"
      : role === "EMPLOYER"
        ? "employer"
        : undefined;
  return (
    <div
      data-workspace={workspace}
      className="flex min-h-dvh flex-col bg-canvas"
    >
      <Suspense fallback={null}>
        {workspace ? (
          <WorkspaceHeader role={workspace} />
        ) : role ? (
          <ModeratorNavigation />
        ) : null}
      </Suspense>
      {children}
    </div>
  );
}
