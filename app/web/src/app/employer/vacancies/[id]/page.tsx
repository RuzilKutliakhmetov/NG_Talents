import { Suspense } from "react";

import { VacancyEditorPage } from "@/features/employer/components/vacancy-editor-page";
import { Skeleton } from "@/components/ui/skeleton";

interface ViewVacancyRouteProps {
  params: Promise<{ id: string }>;
}

export default function ViewVacancyRoute({
  params,
}: ViewVacancyRouteProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          <Skeleton className="h-[700px] rounded-2xl" />
        </main>
      }
    >
      <ResolvedViewVacancyRoute params={params} />
    </Suspense>
  );
}

async function ResolvedViewVacancyRoute({
  params,
}: ViewVacancyRouteProps) {
  const { id } = await params;
  return <VacancyEditorPage preview vacancyId={id} />;
}
