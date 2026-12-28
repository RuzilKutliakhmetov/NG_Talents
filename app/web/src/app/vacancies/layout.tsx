import type { ReactNode } from "react";

export default function VacanciesLayout({ children }: { children: ReactNode }) {
  return (
    <div data-workspace="candidate" className="flex flex-1 flex-col bg-canvas">
      {children}
    </div>
  );
}
