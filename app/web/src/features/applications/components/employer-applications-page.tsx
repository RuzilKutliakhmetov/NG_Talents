"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authStore } from "@/features/auth/store";
import { useEmployerId } from "@/features/employer/company-id";
import { getManagedVacancies } from "@/features/employer/api";
import { formatApiError } from "@/features/employer/lib";
import { formatPublishedDate } from "@/features/vacancies/lib";
import { getEmployerApplications } from "../api";
import { applicationKeys, useUpdateEmployerApplicationStatus } from "../hooks";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  type EmployerApplication,
  type EmployerApplicationQuery,
  type EmployerStatus,
} from "../types";

const columns = [
  { title: "Новые", filter: { status: "NEW" }, color: "bg-blue-600" },
  {
    title: "На рассмотрении",
    filter: { stage: "review" },
    color: "bg-violet-600",
  },
  {
    title: "Интервью",
    filter: { status: "INTERVIEW" },
    color: "bg-orange-500",
  },
  { title: "Оффер", filter: { status: "OFFER" }, color: "bg-emerald-600" },
] as const;
const field =
  "h-10 min-w-0 max-w-full rounded-lg border border-input bg-card px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring";

export function EmployerApplicationsPage() {
  const userId = authStore((s) => s.user?.id);
  const employerId = useEmployerId(userId);
  if (!employerId)
    return (
      <main className="p-8">
        <h1 className="mb-4 text-xl font-bold">Компания не подключена</h1>
        <Link className={buttonVariants()} href="/employer/company">
          Подключить компанию
        </Link>
      </main>
    );
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Board key={employerId} employerId={employerId} />
    </Suspense>
  );
}

function Board({ employerId }: { employerId: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const view = params.get("view") || (params.has("status") ? "list" : "board");
  const vacancyId = params.get("vacancyId") || undefined;
  const search = params.get("search") || undefined;
  const status = APPLICATION_STATUSES.find((s) => s === params.get("status"));
  const active =
    columns.find((c) => c.title === params.get("column")) ?? columns[0];
  function change(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === "view") next.delete("status");
    router.replace("/employer/applications?" + next.toString(), {
      scroll: false,
    });
  }
  const vacancies = useInfiniteQuery({
    queryKey: ["employer", employerId, "vacancies", "board-options"],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      getManagedVacancies(employerId, {
        page: pageParam,
        limit: 50,
        sort: "createdAt",
        direction: "desc",
      }),
    getNextPageParam: ({ meta }) =>
      meta.page < meta.totalPages ? meta.page + 1 : undefined,
  });
  const options = vacancies.data?.pages.flatMap((p) => p.items) ?? [];
  const filters = { vacancyId, search };
  return (
    <main className="mx-auto w-full max-w-[85rem] flex-1 space-y-6 px-4 py-8 sm:px-6">
      <Link
        href="/employer/vacancies"
        className="text-xs font-bold tracking-wider text-primary uppercase"
      >
        ← Вакансии
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-bold tracking-tight">Кандидаты</h1>
        <div className="flex max-w-full flex-wrap gap-2">
          <select
            className={field + " w-80"}
            aria-label="Вакансия"
            value={vacancyId ?? ""}
            onChange={(e) => change("vacancyId", e.target.value)}
          >
            <option value="">Все вакансии</option>
            {vacancyId && !options.some((o) => o.id === vacancyId) && (
              <option value={vacancyId}>Выбранная вакансия</option>
            )}
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
          </select>
          {vacancies.isError ? (
            <Button variant="outline" onClick={() => void vacancies.refetch()}>
              Повторить загрузку вакансий
            </Button>
          ) : (
            vacancies.hasNextPage && (
              <Button
                variant="outline"
                disabled={vacancies.isFetching}
                onClick={() => void vacancies.fetchNextPage()}
              >
                Ещё вакансии
              </Button>
            )
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <form
          className="flex max-w-full gap-2"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            change(
              "search",
              String(new FormData(e.currentTarget).get("q")).trim(),
            );
          }}
        >
          <input
            key={search ?? ""}
            className={field + " w-72"}
            name="q"
            maxLength={100}
            defaultValue={search}
            placeholder="Поиск по имени или навыку"
            aria-label="Имя или навык"
          />
          <Button type="submit" variant="outline">
            Найти
          </Button>
        </form>
        {view === "list" && (
          <select
            className={field}
            aria-label="Статус"
            value={status ?? ""}
            onChange={(e) => change("status", e.target.value)}
          >
            <option value="">Все статусы</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {APPLICATION_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        )}
        {(search || vacancyId || status) && (
          <Link
            className="text-sm text-primary"
            href={"/employer/applications?view=" + encodeURIComponent(view)}
          >
            Сбросить
          </Link>
        )}
        <div className="flex flex-wrap gap-1 lg:ml-auto">
          {[
            ["board", "Воронка"],
            ["list", "Список"],
            ["completed", "Завершённые"],
          ].map(([key, title]) => (
            <Button
              key={key}
              size="sm"
              aria-pressed={key === view}
              variant={key === view ? "secondary" : "ghost"}
              onClick={() => change("view", key)}
            >
              {title}
            </Button>
          ))}
        </div>
      </div>
      {view === "list" || view === "completed" ? (
        <Lane
          employerId={employerId}
          title={view === "list" ? "Все отклики" : "Завершённые"}
          filters={{
            ...filters,
            ...(view === "list" ? { status } : { stage: "completed" }),
          }}
          list
        />
      ) : (
        <>
          <select
            aria-label="Этап воронки"
            className={field + " w-full lg:hidden"}
            value={active.title}
            onChange={(e) => change("column", e.target.value)}
          >
            {columns.map((c) => (
              <option key={c.title}>{c.title}</option>
            ))}
          </select>
          <div className="grid gap-4 lg:grid-cols-4">
            {columns.map((c) => (
              <div
                key={c.title}
                className={c === active ? "min-w-0" : "hidden min-w-0 lg:block"}
              >
                <Lane
                  employerId={employerId}
                  title={c.title}
                  color={c.color}
                  filters={{ ...filters, ...c.filter }}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}

type Filters = Pick<
  EmployerApplicationQuery,
  "status" | "stage" | "search" | "vacancyId"
>;
function Lane({
  employerId,
  title,
  filters,
  color = "bg-primary",
  list = false,
}: {
  employerId: string;
  title: string;
  filters: Filters;
  color?: string;
  list?: boolean;
}) {
  const query = useInfiniteQuery({
    queryKey: [
      ...applicationKeys.employerLists(employerId),
      "infinite",
      filters,
      list,
    ],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      getEmployerApplications(employerId, {
        ...filters,
        page: pageParam,
        limit: list ? 20 : 8,
        sort: "appliedAt",
        direction: "desc",
      }),
    getNextPageParam: ({ pagination: p }) =>
      p.page < p.totalPages ? p.page + 1 : undefined,
    retry: false,
  });
  const total = query.data?.pages[0].pagination.total;
  return (
    <section className="min-h-64 space-y-3 rounded-2xl border bg-muted p-3 lg:min-h-[60vh]">
      <h2 className="flex items-center gap-2 font-semibold">
        <span className={"size-2 rounded-full " + color} />
        {title}
        <span className="ml-auto text-sm text-primary">{total}</span>
      </h2>
      {query.isPending && <Skeleton className="h-32 bg-card" />}
      {query.data?.pages
        .flatMap((p) => p.items)
        .map((item) => (
          <Applicant
            key={item.id}
            item={item}
            employerId={employerId}
            list={list}
          />
        ))}
      {total === 0 && (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Нет откликов
        </p>
      )}
      {query.isError ? (
        <div role="alert" className="text-sm">
          {formatApiError(query.error)}{" "}
          <Button
            variant="outline"
            onClick={() =>
              void (query.isFetchNextPageError
                ? query.fetchNextPage()
                : query.refetch())
            }
          >
            Повторить
          </Button>
        </div>
      ) : (
        query.hasNextPage && (
          <Button
            className="w-full"
            variant="outline"
            disabled={query.isFetching}
            onClick={() => void query.fetchNextPage()}
          >
            Показать ещё
          </Button>
        )
      )}
    </section>
  );
}

function Applicant({
  item,
  employerId,
  list,
}: {
  item: EmployerApplication;
  employerId: string;
  list: boolean;
}) {
  const mutation = useUpdateEmployerApplicationStatus(employerId, item.id);
  const client = useQueryClient();
  async function move(status: EmployerStatus) {
    if (!status || mutation.isPending) return;
    if (
      !window.confirm(
        "Изменить статус на «" + APPLICATION_STATUS_LABELS[status] + "»?",
      )
    )
      return;
    try {
      await mutation.mutateAsync({ status });
      toast.success("Статус обновлён");
    } catch (error) {
      toast.error(formatApiError(error));
      await client.invalidateQueries({
        queryKey: applicationKeys.employerLists(employerId),
      });
    }
  }
  return (
    <article className="space-y-2 rounded-xl border bg-card p-4 text-sm wrap-anywhere">
      {item.hidden ? (
        <strong>Профиль скрыт</strong>
      ) : (
        <Link
          className="font-bold hover:text-primary"
          href={"/employer/applications/" + item.id}
        >
          {item.candidate.firstName} {item.candidate.lastName}
        </Link>
      )}
      {list && item.candidate.email && <p>{item.candidate.email}</p>}
      <p className="text-muted-foreground">{item.vacancy.title}</p>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="rounded-md bg-secondary px-2 py-1 text-secondary-foreground">
          {APPLICATION_STATUS_LABELS[item.status]}
        </span>
        <time dateTime={item.appliedAt}>
          {formatPublishedDate(item.appliedAt)}
        </time>
      </div>
      {!item.hidden && (
        <div className="flex items-center gap-2 border-t pt-2">
          {item.allowedStatuses.length > 0 && (
            <select
              aria-label={
                "Изменить статус — " +
                item.candidate.firstName +
                " " +
                item.candidate.lastName
              }
              disabled={mutation.isPending}
              className="h-8 min-w-0 rounded-md border bg-background px-1 text-xs"
              value=""
              onChange={(e) => void move(e.target.value as EmployerStatus)}
            >
              <option value="">Изменить этап</option>
              {item.allowedStatuses.map((s) => (
                <option key={s} value={s}>
                  {APPLICATION_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          )}
          {item.conversationId && (
            <Link
              className="ml-auto text-primary"
              href={"/employer/messages/" + item.conversationId}
            >
              Чат
            </Link>
          )}
        </div>
      )}
    </article>
  );
}
