import type { ReactNode } from "react";

import { AuthGuard } from "@/features/auth/components/auth-guard";
import { EmployerMessagesWidget } from "@/features/messages/components/candidate-messages-widget";

export default function EmployerLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard requiredRole="EMPLOYER">
      <div data-workspace="employer" className="flex flex-1 flex-col bg-canvas">
        {children}
        <EmployerMessagesWidget />
      </div>
    </AuthGuard>
  );
}
