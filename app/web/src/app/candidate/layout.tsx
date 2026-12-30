import type { ReactNode } from "react";

import { MessagesWidget } from "@features/messages/components";

export default function CandidateLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div data-workspace="candidate" className="flex flex-1 flex-col bg-canvas">
      {children}
      <MessagesWidget role="CANDIDATE" />
    </div>
  );
}
