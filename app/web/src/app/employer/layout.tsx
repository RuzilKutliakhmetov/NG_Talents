import type { ReactNode } from "react";

import { AuthGuard } from "@features/auth/components";
import { MessagesWidget } from "@features/messages/components";

export default function EmployerLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard requiredRole="EMPLOYER">
      <div data-workspace="employer" className="flex flex-1 flex-col bg-canvas">
        {children}
        <MessagesWidget role="EMPLOYER" />
      </div>
    </AuthGuard>
  );
}
