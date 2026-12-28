"use client";
import type { ReactNode } from "react";
import { authStore } from "@/features/auth/store";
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
      className="flex flex-1 flex-col bg-canvas"
    >
      {children}
    </div>
  );
}
