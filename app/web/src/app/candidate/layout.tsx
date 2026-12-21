import type { ReactNode } from "react";

import { CandidateNavigation } from "@/features/applications/components/candidate-navigation";
import { CandidateMessagesWidget } from "@/features/messages/components/candidate-messages-widget";

export default function CandidateLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div data-workspace="candidate" className="flex min-h-screen flex-col bg-canvas">
      <CandidateNavigation />
      {children}
      <CandidateMessagesWidget />
    </div>
  );
}
