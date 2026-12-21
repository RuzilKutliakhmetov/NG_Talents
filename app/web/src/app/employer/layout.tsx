import type { ReactNode } from "react";

import { AuthGuard } from "@/features/auth/components/auth-guard";
import { EmployerNavigation } from "@/features/employer/components/employer-navigation";
import { EmployerMessagesWidget } from "@/features/messages/components/candidate-messages-widget";

export default function EmployerLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard requiredRole="EMPLOYER">
      <div data-workspace="employer" className="flex min-h-screen flex-col bg-canvas">
        <EmployerNavigation />
        {children}
        <EmployerMessagesWidget />
      </div>
    </AuthGuard>
  );
}
