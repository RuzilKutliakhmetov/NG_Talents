"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BriefcaseBusiness, Users, CalendarDays, Clock3 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authStore } from "@/features/auth/store";
import { apiClient } from "@/lib/api/client";
import { useEmployerId } from "../company-id";
import { formatApiError } from "../lib";

const labels = {
  DRAFT: "Черновик",
  PENDING_MODERATION: "Ожидает модерации",
  MODERATION: "На модерации",
  PUBLISHED: "Опубликована",
  PAUSED: "Приостановлена",
  CLOSED: "Закрыта",
  REJECTED: "Отклонена",
  ARCHIVED: "В архиве",
  UNPUBLISHED: "Снята с публикации",
};
type Metrics = { count: number; interviews: number; hours: number | null };
type Overview = {
  company: string;
  active: number;
  drafts: number;
  interviewCount: number;
  current: Metrics;
  previous: Metrics;
  daily: { date: string; count: number }[];
  next: {
    id: string;
    candidate: { firstName: string; lastName: string };
    vacancy: { title: string };
  }[];
  vacancies: {
    id: string;
    title: string;
    status: keyof typeof labels;
    updatedAt: string;
    total: number;
    fresh: number;
  }[];
};
const panel = "min-w-0 rounded-2xl border bg-card p-5";
const link = "font-medium text-primary hover:underline";
function diff(value: number | null, previous: number | null) {
  if (value === null || previous === null) return "Недостаточно данных";
  if (!previous) return value ? "В прошлом периоде — 0" : "Без изменений";
  const n = Math.round(((value - previous) * 100) / previous);
  return n ? (n > 0 ? "+" : "") + n + "% к прошлому периоду" : "Без изменений";
}
function Trend({ daily }: { daily: Overview["daily"] }) {
  const max = Math.max(1, ...daily.map((d) => d.count));
  const points = daily.map((d, i) => [
    (i * 600) / (daily.length - 1),
    150 - (140 * d.count) / max,
  ]);
  const line = points.map((p) => p.join(",")).join(" ");
  const date = (s: string) => s.slice(5).split("-").reverse().join(".");
  return (
    <section className={panel}>
      <h2 className="text-xl font-bold">Динамика откликов</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Все вакансии · {date(daily[0].date)} —{" "}
        {date(daily[daily.length - 1].date)}
      </p>
      {daily.some((d) => d.count) ? (
        <div className="mt-5 flex gap-3">
          <div className="flex flex-col justify-between pb-7 text-xs text-muted-foreground">
            <span>{max}</span>
            <span>0</span>
          </div>
          <div className="min-w-0 flex-1">
            <svg
              viewBox="0 0 600 160"
              preserveAspectRatio="none"
              className="h-44 w-full overflow-visible text-primary"
              aria-hidden
            >
              <defs>
                <linearGradient id="trend" x2="0" y2="1">
                  <stop stopColor="currentColor" stopOpacity=".25" />
                  <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
                </linearGradient>
              </defs>
              {[10, 45, 80, 115, 150].map((y) => (
                <path
                  key={y}
                  d={"M0 " + y + " h600"}
                  className="stroke-border"
                  strokeDasharray="4 4"
                />
              ))}
              <polygon
                points={"0,150 " + line + " 600,150"}
                fill="url(#trend)"
              />
              <polyline
                points={line}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
              {points.map(([x, y], i) => (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={daily.length > 30 ? 2 : 4}
                  className="fill-card stroke-primary"
                  strokeWidth="2"
                >
                  <title>
                    {date(daily[i].date)} — {daily[i].count}
                  </title>
                </circle>
              ))}
            </svg>
            <div className="flex justify-between text-xs text-muted-foreground">
              {[0, 0.25, 0.5, 0.75, 1].map((n) => (
                <span key={n}>
                  {date(daily[Math.round(n * (daily.length - 1))].date)}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p className="py-12 text-center text-muted-foreground">
          За выбранный период откликов нет.
        </p>
      )}
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-primary">
          Данные по дням
        </summary>
        <ul className="max-h-48 overflow-auto">
          {daily.map((d) => (
            <li key={d.date} className="flex justify-between border-b py-1">
              <time>{d.date}</time>
              <span>{d.count}</span>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

export function EmployerDashboard() {
  const userId = authStore((s) => s.user?.id);
  const id = useEmployerId(userId);
  const [days, setDays] = useState(7);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const query = useQuery({
    queryKey: ["employer", id, "dashboard", days, timeZone],
    refetchOnWindowFocus: true,
    refetchInterval: 30000,
    enabled: Boolean(id),
    queryFn: async () =>
      (
        await apiClient.get<Overview>(
          "/employer/" + encodeURIComponent(id!) + "/dashboard",
          { params: { days, timeZone } },
        )
      ).data,
    retry: false,
    staleTime: 0,
  });
  const data = query.data;
  return (
    <main className="mx-auto w-full max-w-[85rem] flex-1 space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/employer/company"
            className="text-xs font-semibold tracking-wider text-primary uppercase"
          >
            Рабочее пространство / {data?.company || "Компания"}
          </Link>
          <h1 className="mt-3 text-4xl font-bold tracking-tight">
            Обзор найма
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Вакансии, отклики и работа с кандидатами
          </p>
        </div>
        {id && (
          <select
            className="h-10 rounded-lg border bg-card px-3 text-sm"
            aria-label="Период отчёта"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            {[7, 30, 90].map((n) => (
              <option key={n} value={n}>
                Последние {n} дней
              </option>
            ))}
          </select>
        )}
      </header>
      {!id ? (
        <Link href="/employer/company" className={buttonVariants()}>
          Подключить компанию
        </Link>
      ) : query.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
          <Skeleton className="col-span-full h-72" />
        </div>
      ) : query.isError ? (
        <div role="alert" className={panel}>
          {formatApiError(query.error)}{" "}
          <Button variant="outline" onClick={() => void query.refetch()}>
            Повторить
          </Button>
        </div>
      ) : (
        data && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  [
                    BriefcaseBusiness,
                    "Активные вакансии",
                    data.active,
                    "Сейчас · черновиков " + data.drafts,
                  ],
                  [
                    Users,
                    "Отклики за период",
                    data.current.count,
                    diff(data.current.count, data.previous.count),
                  ],
                  [
                    CalendarDays,
                    "Переходы на интервью",
                    data.current.interviews,
                    diff(data.current.interviews, data.previous.interviews),
                  ],
                  [
                    Clock3,
                    "До первой реакции",
                    data.current.hours === null
                      ? "—"
                      : data.current.hours < 1
                        ? Math.round(data.current.hours * 60) + " мин"
                        : data.current.hours.toLocaleString("ru-RU", {
                            maximumFractionDigits: 1,
                          }) + " ч",
                    diff(data.current.hours, data.previous.hours),
                  ],
                ] as const
              ).map(([Icon, title, value, note]) => (
                <section key={title} className={`${panel} bg-linear-to-br from-secondary to-card to-70%`}>
                  <h2 className="flex items-center gap-2 text-sm font-medium">
                    <Icon
                      aria-hidden
                      className="size-9 rounded-lg bg-primary p-2 text-primary-foreground"
                    />
                    {title}
                  </h2>
                  <strong className="my-2 block text-3xl">{value}</strong>
                  <p className="text-xs text-muted-foreground">{note}</p>
                </section>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Первая реакция — среднее время до просмотра или другой смены
              статуса работодателем по откликам периода. Отклики без реакции
              исключены. Часовой пояс — {timeZone}.
            </p>
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
              <Trend daily={data.daily} />
              <section className={panel}>
                <h2 className="text-xl font-bold">
                  На этапе интервью · {data.interviewCount}
                </h2>
                <div className="my-4 divide-y">
                  {data.next.map((item) => (
                    <Link
                      className="block py-3 text-sm hover:text-primary"
                      key={item.id}
                      href={"/employer/applications/" + item.id}
                    >
                      <strong>
                        {item.candidate.firstName} {item.candidate.lastName}
                      </strong>
                      <p className="truncate text-muted-foreground">
                        {item.vacancy.title}
                      </p>
                    </Link>
                  ))}
                  {!data.next.length && (
                    <p className="text-sm text-muted-foreground">
                      {data.interviewCount
                        ? "Профили скрыты"
                        : "Сейчас нет кандидатов на этом этапе."}
                    </p>
                  )}
                </div>
                <Link
                  className={link}
                  href="/employer/applications?view=list&status=INTERVIEW"
                >
                  Все кандидаты на интервью →
                </Link>
              </section>
            </div>
            <section className={panel}>
              <div className="mb-4 flex flex-wrap justify-between gap-2">
                <h2 className="text-xl font-bold">Мои вакансии</h2>
                <Link className={link} href="/employer/vacancies">
                  Все вакансии →
                </Link>
              </div>
              {data.vacancies.length ? (
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted text-xs text-muted-foreground max-md:sr-only">
                    <tr>
                      {[
                        "Вакансия",
                        "Статус",
                        "Отклики",
                        "Новые",
                        "Обновлено",
                      ].map((t) => (
                        <th className="p-3" key={t}>
                          {t}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.vacancies.map((v) => {
                      const url = "/employer/applications?vacancyId=" + v.id;
                      return (
                        <tr
                          key={v.id}
                          className="border-b last:border-0 max-md:grid max-md:grid-cols-2 max-md:gap-2 max-md:py-4 md:*:p-3"
                        >
                          <td className="col-span-2 wrap-anywhere">
                            <Link className={link} href={url}>
                              {v.title}
                            </Link>
                          </td>
                          <td className="col-span-2">
                            <span
                              className={
                                "rounded-md px-2 py-1 text-xs " +
                                (v.status === "PUBLISHED"
                                  ? "bg-emerald-50 text-emerald-800"
                                  : "bg-muted")
                              }
                            >
                              {labels[v.status]}
                            </span>
                          </td>
                          <td>
                            <Link className={link} href={url + "&view=list"}>
                              <span className="md:sr-only">Отклики </span>
                              {v.total}
                            </Link>
                          </td>
                          <td>
                            <Link
                              className={link}
                              href={url + "&view=list&status=NEW"}
                            >
                              <span className="md:sr-only">Новые </span>
                              {v.fresh}
                            </Link>
                          </td>
                          <td className="col-span-2 text-muted-foreground">
                            {new Date(v.updatedAt).toLocaleDateString("ru-RU")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <Link
                  href="/employer/vacancies/new"
                  className={buttonVariants()}
                >
                  Создать первую вакансию
                </Link>
              )}
            </section>
          </>
        )
      )}
    </main>
  );
}
