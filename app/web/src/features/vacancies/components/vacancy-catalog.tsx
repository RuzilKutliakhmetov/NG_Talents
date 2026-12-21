"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button, buttonVariants } from "@/components/ui/button";
import { VacancyFilters } from "@/features/vacancies/components/vacancy-filters";
import { VacancyListSkeleton } from "@/features/vacancies/components/vacancy-list-skeleton";
import { VacancyList } from "@/features/vacancies/components/vacancy-list";
import {
  VacancyEmptyState,
  VacancyErrorState,
} from "@/features/vacancies/components/vacancy-states";
import { VacancyPagination } from "@/features/vacancies/components/vacancy-pagination";
import { getApiErrorStatus } from "@/lib/api/api-error";

import {
  getSearchParamsSignature,
  getRegionLabel,
  getEmploymentLabel,
  getWorkFormatLabel,
  getCertificationLabel,
  hasInvalidSalaryRange,
  parseVacancySearchParams,
  serializeVacancySearchParams,
} from "../lib";
import { usePublicVacancies } from "../hooks";
import type { VacancyListParams, VacancySearchParams } from "../types";
import { SavedSearches } from "@/features/candidate/components/saved-searches";
import { Recommendations } from "@/features/candidate/components/recommendations";
import { authStore } from "@/features/auth/store";

interface VacancyCatalogProps {
  searchParams: VacancySearchParams;
}

function createVacanciesUrl(params: VacancyListParams) {
  const query = serializeVacancySearchParams(params);
  return query ? `/vacancies?${query}` : "/vacancies";
}

export function VacancyCatalog({ searchParams }: VacancyCatalogProps) {
  const [expanded, setExpanded] = useState(false);
  const signature = getSearchParamsSignature(searchParams);
  const user = authStore((state) => state.user);
  const recommended = searchParams.tab === "recommendations";
  if (user?.role === "CANDIDATE")
    return (
      <>
        <nav className="mx-auto flex w-full max-w-[85rem] flex-wrap gap-2 px-4 pt-6 sm:px-6">
          <Link
            href="/vacancies"
            className={buttonVariants({
              variant: recommended ? "ghost" : "default",
            })}
          >
            Все вакансии
          </Link>
          <Link
            href="/vacancies?tab=recommendations"
            className={buttonVariants({
              variant: recommended ? "default" : "ghost",
            })}
          >
            Рекомендации
          </Link>
          <Link
            href="/candidate/favorites"
            className={buttonVariants({ variant: "ghost" })}
          >
            Избранное
          </Link>
          <Link
            href="/candidate/history"
            className={buttonVariants({ variant: "ghost" })}
          >
            История
          </Link>
        </nav>
        {recommended ? (
          <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
            <Recommendations key={user.id} userId={user.id} />
          </main>
        ) : (
          <VacancyCatalogState
            key={signature}
            expanded={expanded}
            toggleFilters={() => setExpanded((value) => !value)}
            initialSearchParams={searchParams}
          />
        )}
      </>
    );
  return (
    <VacancyCatalogState
      key={signature}
      expanded={expanded}
      toggleFilters={() => setExpanded((value) => !value)}
      initialSearchParams={searchParams}
    />
  );
}

function VacancyCatalogState({
  initialSearchParams,
  expanded,
  toggleFilters,
}: {
  expanded: boolean;
  toggleFilters: () => void;
  initialSearchParams: VacancySearchParams;
}) {
  const router = useRouter();
  const [filters, setFilters] = useState(() =>
    parseVacancySearchParams(initialSearchParams),
  );
  const filtersRef = useRef(filters);

  const updateFilters = useCallback(
    (updates: Partial<VacancyListParams>) => {
      const next = {
        ...filtersRef.current,
        ...updates,
        page: 1,
      };
      filtersRef.current = next;
      setFilters(next);
      router.replace(createVacanciesUrl(next), { scroll: false });
    },
    [router],
  );

  const changePage = useCallback(
    (page: number) => {
      const next = { ...filtersRef.current, page };
      filtersRef.current = next;
      setFilters(next);
      router.replace(createVacanciesUrl(next), { scroll: false });
    },
    [router],
  );

  const resetFilters = useCallback(() => {
    const next = parseVacancySearchParams({});
    filtersRef.current = next;
    setFilters(next);
    router.replace("/vacancies", { scroll: false });
  }, [router]);

  const vacanciesQuery = usePublicVacancies(filters);
  const data = vacanciesQuery.data;

  useEffect(() => {
    if (!data) return;
    const lastPage = Math.max(data.meta.totalPages, 1);
    if (filters.page > lastPage) {
      router.replace(createVacanciesUrl({ ...filters, page: lastPage }), {
        scroll: false,
      });
    }
  }, [data, filters, router]);

  const status = vacanciesQuery.error
    ? getApiErrorStatus(vacanciesQuery.error)
    : undefined;
  const invalidSalary = hasInvalidSalaryRange(initialSearchParams);
  const chips = [
    ["title", filters.title],
    ["locationCity", filters.locationCity],
    [
      "locationRegion",
      filters.locationRegion && getRegionLabel(filters.locationRegion),
    ],
    [
      "employmentType",
      filters.employmentType && getEmploymentLabel(filters.employmentType),
    ],
    [
      "workFormat",
      filters.workFormat && getWorkFormatLabel(filters.workFormat),
    ],
    [
      "certification",
      filters.certification && getCertificationLabel(filters.certification),
    ],
    ["salaryMin", filters.salaryMin != null && "От " + filters.salaryMin],
    ["salaryMax", filters.salaryMax != null && "До " + filters.salaryMax],
  ] as const;
  const total = data?.meta.total;
  const plural = new Intl.PluralRules("ru").select(total ?? 0);
  const count =
    total === undefined
      ? "Поиск вакансий"
      : total +
        " " +
        (plural === "one"
          ? "вакансия"
          : plural === "few"
            ? "вакансии"
            : "вакансий");
  return (
    <main className="w-full flex-1">
      <header className="border-b bg-card">
        <div className="mx-auto max-w-[85rem] px-4 py-6 sm:px-6">
          <div className="mb-4 text-sm text-muted-foreground">
            <Link href="/" className="hover:text-primary">
              NG Talents
            </Link>{" "}
            / Вакансии / Поиск
          </div>
          <form
            role="search"
            className="grid gap-3 md:grid-cols-[1fr_25%_auto]"
            onSubmit={(event) => {
              event.preventDefault();
              const fields = new FormData(event.currentTarget);
              updateFilters({
                title: String(fields.get("title")).trim() || undefined,
                locationCity:
                  String(fields.get("locationCity")).trim() || undefined,
              });
            }}
          >
            <input
              className="h-12 min-w-0 rounded-xl border border-input px-4 focus-visible:ring-2 focus-visible:ring-ring"
              name="title"
              defaultValue={filters.title}
              placeholder="Должность"
              aria-label="Должность"
            />
            <input
              className="h-12 min-w-0 rounded-xl border border-input px-4 focus-visible:ring-2 focus-visible:ring-ring"
              name="locationCity"
              defaultValue={filters.locationCity}
              placeholder="Любой город"
              aria-label="Город"
            />
            <Button type="submit" className="h-12 px-6">
              Найти вакансии
            </Button>
          </form>
          {chips.some(([, label]) => label) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {chips.map(
                ([key, label]) =>
                  label && (
                    <button
                      type="button"
                      key={key}
                      aria-label={"Убрать фильтр " + label}
                      className="max-w-full rounded-lg bg-secondary px-3 py-1 text-sm wrap-anywhere text-secondary-foreground hover:underline"
                      onClick={() => updateFilters({ [key]: undefined })}
                    >
                      {label} ×
                    </button>
                  ),
              )}
              <Button variant="link" size="sm" onClick={resetFilters}>
                Сбросить
              </Button>
            </div>
          )}
        </div>
      </header>
      <div className="mx-auto grid max-w-[85rem] items-start gap-6 px-4 py-7 sm:px-6 lg:grid-cols-[17.25rem_minmax(0,1fr)]">
        <Button
          type="button"
          className="lg:hidden"
          variant="outline"
          aria-expanded={expanded}
          aria-controls="catalog-filters"
          onClick={toggleFilters}
        >
          {expanded ? "Скрыть фильтры" : "Показать фильтры"}
        </Button>
        <aside
          id="catalog-filters"
          className={expanded ? "min-w-0" : "hidden min-w-0 lg:block"}
        >
          <VacancyFilters
            filters={filters}
            onChange={updateFilters}
            onReset={resetFilters}
            invalidSalaryFromUrl={invalidSalary}
          />
          <SavedSearches
            filters={filters}
            onApply={(updates) =>
              updateFilters({
                ...Object.fromEntries(chips.map(([key]) => [key, undefined])),
                ...updates,
              })
            }
          />
        </aside>
        <section className="min-w-0" aria-live="polite">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-tight wrap-anywhere sm:text-3xl">
              {filters.title && filters.title + ": "}
              {count}
            </h1>
            <select
              aria-label="Сортировка"
              className="h-10 rounded-lg border bg-card px-3 text-sm"
              value={filters.sort + ":" + filters.direction}
              onChange={(event) => {
                const [sort, direction] = event.target.value.split(":");
                updateFilters({
                  sort: sort as VacancyListParams["sort"],
                  direction: direction as VacancyListParams["direction"],
                });
              }}
            >
              {Object.entries({
                createdAt: "Дата создания",
                salaryMin: "Минимальный доход",
                salaryMax: "Максимальный доход",
              }).map(([field, label]) =>
                ["desc", "asc"].map((order) => (
                  <option key={field + order} value={field + ":" + order}>
                    {label} {order === "desc" ? "↓" : "↑"}
                  </option>
                )),
              )}
            </select>
          </div>
          {vacanciesQuery.isPending ? (
            <VacancyListSkeleton />
          ) : vacanciesQuery.isError ? (
            <VacancyErrorState
              status={status}
              onRetry={() => void vacanciesQuery.refetch()}
            />
          ) : !data ? (
            <VacancyListSkeleton />
          ) : data.items.length === 0 ? (
            <VacancyEmptyState onReset={resetFilters} />
          ) : (
            <>
              <VacancyList vacancies={data.items} searchContext={filters} />
              <div className="mt-6">
                <VacancyPagination meta={data.meta} onPageChange={changePage} />
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
