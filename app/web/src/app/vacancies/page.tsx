import type { VacancySearchParams } from '@/types/vacancies.interface'
import { Suspense } from "react";

import { VacancyCatalogPage } from "@features/vacancies/pages";
import { VacancyListSkeleton } from "@features/vacancies/components";

interface VacanciesPageProps {
  searchParams: Promise<VacancySearchParams>
}

export default function VacanciesPage({
  searchParams,
}: VacanciesPageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
          <VacancyListSkeleton />
        </main>
      }
    >
      <ResolvedVacanciesPage searchParams={searchParams} />
    </Suspense>
  );
}

async function ResolvedVacanciesPage({
  searchParams,
}: VacanciesPageProps) {
  return <VacancyCatalogPage searchParams={await searchParams} />;
}
