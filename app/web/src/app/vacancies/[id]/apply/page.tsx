import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { VacancyApplicationAction } from "@/features/applications/components/vacancy-application-action";

export default function ApplyPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-8 h-96 w-full max-w-workspace" />}>
      <VacancyApplicationAction />
    </Suspense>
  );
}
