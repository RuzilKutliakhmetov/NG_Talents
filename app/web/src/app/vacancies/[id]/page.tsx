import type { VacancySearchParams } from '@/types/vacancies.interface'
import type { IdRouteProps } from '@/types/routes.interface'
import { Suspense } from "react";

import { VacancyDetailPage } from "@features/vacancies/pages";
import { VacancyListSkeleton } from "@features/vacancies/components";

interface VacancyPageProps extends IdRouteProps {
  searchParams: Promise<VacancySearchParams>
}

export default function VacancyPage({
  params,
  searchParams,
}: VacancyPageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6">
          <VacancyListSkeleton />
        </main>
      }
    >
      <ResolvedVacancyPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ResolvedVacancyPage({
  params,
  searchParams,
}: VacancyPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <VacancyDetailPage id={id} searchParams={query} />;
}
