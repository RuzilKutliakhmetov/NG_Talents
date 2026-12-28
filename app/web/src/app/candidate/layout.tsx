import type { ReactNode } from "react";

import { CandidateMessagesWidget } from "@/features/messages/components/candidate-messages-widget";

export default function CandidateLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div data-workspace="candidate" className="flex flex-1 flex-col bg-canvas">
      {children}
      <CandidateMessagesWidget />
    </div>
  );
}
