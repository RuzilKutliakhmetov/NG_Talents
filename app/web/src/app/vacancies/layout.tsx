import { Suspense, type ReactNode } from "react";
import { CandidateNavigation } from "@/features/applications/components/candidate-navigation";

export default function VacanciesLayout({ children }: { children: ReactNode }) {
  return (
    <div data-workspace="candidate" className="flex min-h-screen flex-col bg-canvas">
      <Suspense fallback={null}>
        <CandidateNavigation />
      </Suspense>
      {children}
    </div>
  );
}
