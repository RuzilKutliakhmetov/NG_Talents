import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock,
  Repeat2,
  CircleCheck,
  Undo2,
  CircleX,
} from "lucide-react";
import { elapsed } from "../inbox/presentation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  useSection,
  Feed,
  Feedback,
  shortDate,
  type AuditEvent,
} from "./shared";
type Counts = { published: number; returned: number; rejected: number };
type Board = {
  today: string;
  now: number;
  first: number;
  repeat: number;
  metrics: Counts & { averageSeconds: number | null };
  daily: (Counts & { day: string })[];
  period: { from: string; to: string };
  oldest: {
    id: string;
    title: string;
    company: string;
    group: "FIRST" | "REPEAT";
    submittedAt: string | null;
  }[];
  recent: AuditEvent[];
};
const segments = [
  [
    "published",
    "Опубликовано",
    "APPROVE",
    "#1aa34e",
    "text-emerald-600",
  ],
  [
    "returned",
    "На доработку",
    "RETURN_FOR_REVISION",
    "#ee571f",
    "text-amber-600",
  ],
  ["rejected", "Отклонено", "REJECT", "#dc2626", "text-rose-600"],
] as const;
const historyUrl = (from: string, to: string, action = "") =>
  "/moderator/audit?" +
  new URLSearchParams({
    from,
    to,
    reviewsOnly: "true",
    ...(action ? { action } : {}),
  });
function Metrics({ data: d }: { data: Board }) {
  const allTime = (action: string) =>
    "/moderator/audit?" +
    new URLSearchParams({ reviewsOnly: "true", action });
  const tone = [
    "border-orange-200 bg-orange-50 text-orange-950",
    "border-violet-200 bg-violet-50 text-violet-950",
    "border-amber-200 bg-amber-50 text-amber-950",
    "border-emerald-200 bg-emerald-50 text-emerald-950",
    "border-rose-200 bg-rose-50 text-rose-950",
  ];
  const cards = [
    [
      Clock,
      1,
      d.first,
      "На первой проверке",
      "Ждут рассмотрения",
      "/moderator/inbox?group=FIRST",
      tone[0],
    ],
    [
      Repeat2,
      2,
      d.repeat,
      "Повторная проверка",
      "После доработки",
      "/moderator/inbox?group=REPEAT",
      tone[1],
    ],
    [
      CircleCheck,
      4,
      d.metrics.published,
      "Опубликовано",
      "За всё время",
      allTime("APPROVE"),
      tone[3],
    ],
    [
      Undo2,
      3,
      d.metrics.returned,
      "Возвращено",
      "За всё время",
      allTime("RETURN_FOR_REVISION"),
      tone[2],
    ],
    [
      CircleX,
      5,
      d.metrics.rejected,
      "Отклонено",
      "За всё время",
      allTime("REJECT"),
      tone[4],
    ],
  ] as const;
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] gap-2.5">
      {cards.map(([Icon, , value, name, subtitle, url, cardTone]) => (
        <Link
          href={url}
          key={name}
          className="group min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Card
            className={
              "h-full gap-3 border p-3 shadow-none transition-shadow group-hover:shadow-md " +
              cardTone
            }
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              <strong className="truncate">{name}</strong>
              <ArrowUpRight
                aria-hidden="true"
                className="ml-auto size-4 shrink-0 opacity-60"
              />
            </div>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <b className="text-2xl leading-none tabular-nums">
                {value.toLocaleString("ru-RU")}
              </b>
              <span className="text-xs text-muted-foreground">{subtitle}</span>
            </div>
          </Card>
        </Link>
      ))}
    </div>
  );
}
function Charts({ daily, period: { from, to } }: Board) {
  const totals = { published: 0, returned: 0, rejected: 0 };
  const bars = daily.map((d) => {
    for (const [key] of segments) totals[key] += d[key];
    return { day: d.day, count: d.published + d.returned + d.rejected };
  });
  const sum = totals.published + totals.returned + totals.rejected;
  const first = (100 * totals.published) / (sum || 1),
    second = (100 * (sum - totals.rejected)) / (sum || 1);
  const ring = sum
    ? "conic-gradient(#1aa34e " +
      first +
      "%,#ee571f 0 " +
      second +
      "%,#dc2626 0)"
    : "#e5e9ef";
  const max = Math.max(
    4,
    Math.ceil(Math.max(...bars.map((b) => b.count)) / 4) * 4,
  );
  return (
    <>
      <Card className="min-w-0 gap-3 p-4">
        <CardHeader className="gap-1 px-0 py-0">
          <CardTitle>Динамика модерации</CardTitle>
          <CardDescription>Решения за выбранный период</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2 px-0">
          <div
            aria-hidden="true"
            className="flex h-32 flex-col justify-between pb-5 text-xs text-muted-foreground"
          >
            {[4, 3, 2, 1, 0].map((n) => (
              <span key={n}>{(max * n) / 4}</span>
            ))}
          </div>
          <div className="overflow-x-auto pb-5">
            <div
              className="flex h-32 border-b bg-[repeating-linear-gradient(to_bottom,#e9edf3_0_1px,transparent_1px_25%)]"
              style={{ minWidth: bars.length * 24 }}
            >
              {bars.map(({ day, count }, i) => (
                <div
                  key={day}
                  className="group relative flex min-w-6 flex-1 items-end justify-center"
                >
                  <Link
                    className="flex h-full w-full items-end justify-center"
                    href={historyUrl(day, day)}
                    aria-label={day + " · решений " + count}
                    title={shortDate(day) + " · решений " + count}
                  >
                    <span
                      className="w-1/2 max-w-10 rounded-t bg-primary"
                      style={{ height: (count * 100) / max + "%" }}
                    />
                    <span className="pointer-events-none absolute top-0 hidden rounded bg-foreground px-1.5 py-0.5 text-xs text-background group-hover:block group-focus-within:block">
                      {count}
                    </span>
                  </Link>
                  {i % Math.min(4, Math.ceil(bars.length / 7)) === 0 && (
                    <span className="absolute top-full whitespace-nowrap text-[10px] text-muted-foreground">
                      {shortDate(day)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="min-w-0 gap-3 p-4">
        <CardHeader className="gap-1 px-0 py-0">
          <CardTitle>Решения модераторов</CardTitle>
          <CardDescription>За выбранный период</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-4 px-0">
          <div
            className="grid size-24 shrink-0 place-items-center rounded-full p-3"
            style={{ background: ring }}
          >
            <div className="grid size-full place-content-center rounded-full bg-background text-center">
              <b className="text-xl tabular-nums text-foreground">{sum}</b>
              <span className="text-xs text-muted-foreground">Всего</span>
            </div>
          </div>
          <div className="min-w-40 flex-1">
            {segments.map(([key, label, action, , colorClass]) => (
              <Link
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted"
                key={key}
                href={historyUrl(from, to, action)}
              >
                <span className={"text-base " + colorClass} aria-hidden="true">
                  ●
                </span>
                {label}
                <strong className="ml-auto tabular-nums text-foreground">
                  {totals[key]}
                </strong>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
export function Dashboard() {
  const search = useSearchParams();
  const params = new URLSearchParams();
  for (const key of ["from", "to"]) {
    const value = search.get(key);
    if (value) params.set(key, value);
  }
  const query = useSection<Board>("dashboard", params);
  const d = query.data;
  const preset = (n: number) =>
    d
      ? new Date(Date.parse(d.today) - (n - 1) * 86400000)
          .toISOString()
          .slice(0, 10)
      : "";
  const queue = "/moderator/inbox?scope=queue";
  return (
    <>
      <Feedback query={query} />
      {query.isError && <Link href="/moderator">Сбросить период</Link>}
      {d && (
        <>
          <Metrics data={d} />
          <div className="mt-2 flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href="/moderator/inbox" />}
            >
              Перейти к модерации вакансий
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
          </div>
          <section className="mt-3 flex flex-wrap items-end gap-3">
            <div className="mr-auto flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight">Аналитика</h2>
              <CalendarDays className="size-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                {shortDate(d.period.from)} — {shortDate(d.period.to)}
              </span>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              {([1, 7, 30] as const).map((days) => (
                <Button
                  key={days}
                  variant={
                    d.period.to === d.today && d.period.from === preset(days)
                      ? "default"
                      : "outline"
                  }
                  size="sm"
                  nativeButton={false}
                  render={
                    <Link
                      href={
                        days === 7
                          ? "/moderator"
                          : "/moderator?from=" + preset(days) + "&to=" + d.today
                      }
                    />
                  }
                  aria-current={
                    d.period.to === d.today && d.period.from === preset(days)
                      ? "page"
                      : undefined
                  }
                >
                  {days === 1 ? "Сегодня" : days === 7 ? "Неделя" : "Месяц"}
                </Button>
              ))}
              <form
                key={params.toString()}
                action="/moderator"
                className="flex flex-wrap items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  const from = String(form.get("from")),
                    to = String(form.get("to"));
                  const days =
                    (Date.parse(to) - Date.parse(from)) / 86400000 + 1;
                  if (days < 1 || days > 366) {
                    toast.error("Выберите период от 1 до 366 дней");
                    return;
                  }
                  window.history.pushState(
                    null,
                    "",
                    "/moderator?" + new URLSearchParams({ from, to }),
                  );
                }}
              >
                <label className="grid gap-1 text-xs text-muted-foreground">
                  С
                  <Input
                    className="w-32"
                    type="date"
                    name="from"
                    required
                    max={d.today}
                    defaultValue={d.period.from}
                  />
                </label>
                <label className="grid gap-1 text-xs text-muted-foreground">
                  По
                  <Input
                    className="w-32"
                    name="to"
                    type="date"
                    required
                    max={d.today}
                    defaultValue={d.period.to}
                  />
                </label>
                <span className="pb-2 text-xs text-muted-foreground">
                  До 366 дней
                </span>
                <Button type="submit" size="sm">
                  Применить
                </Button>
              </form>
            </div>
          </section>
          <div className="mt-2 grid min-w-0 grid-cols-1 gap-2.5 lg:grid-cols-2">
            <Charts {...d} />
            <Card className="min-w-0 gap-3 p-4">
              <CardHeader className="flex-row items-center justify-between gap-2 px-0 py-0">
                <CardTitle>Самые старые заявки</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  nativeButton={false}
                  render={<Link href={queue} />}
                >
                  В очередь
                  <ArrowRight className="size-4" />
                </Button>
              </CardHeader>
              <CardDescription>
                Вакансии, которые дольше всех ждут решения
              </CardDescription>
              <CardContent className="px-0">
                {!d.oldest.length && (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Все заявки проверены
                  </p>
                )}
                {d.oldest.map((v) => (
                  <Link
                    className="flex min-w-0 flex-wrap items-center gap-3 border-b py-2.5 text-sm text-foreground last:border-0 hover:bg-muted/50"
                    key={v.id}
                    href={queue + "&preview=" + v.id}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-violet-100 text-xs font-semibold text-violet-700">
                      {v.company
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((word) => word[0])
                        .join("")
                        .toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate font-medium">
                        {v.title}
                      </strong>
                      <span className="text-muted-foreground">
                        {v.company} · {v.id.slice(0, 8)}
                      </span>
                    </span>
                    <Badge
                      variant="outline"
                      className={
                        v.group === "FIRST"
                          ? "border-blue-200 bg-blue-50 text-blue-700"
                          : "border-violet-200 bg-violet-50 text-violet-700"
                      }
                    >
                      {v.group === "FIRST"
                        ? "На проверке"
                        : "Повторная проверка"}
                    </Badge>
                    <span className="shrink-0 text-xs tabular-nums text-amber-700">
                      {elapsed(v.submittedAt ?? undefined, d.now)}
                    </span>
                  </Link>
                ))}
              </CardContent>
            </Card>
            <Card className="min-w-0 gap-3 p-4">
              <CardHeader className="flex-row items-center justify-between gap-2 px-0 py-0">
                <CardTitle>Последние действия</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  nativeButton={false}
                  render={
                    <Link href={historyUrl(d.period.from, d.period.to)} />
                  }
                >
                  История
                  <ArrowRight className="size-4" />
                </Button>
              </CardHeader>
              <CardDescription>За выбранный период</CardDescription>
              <CardContent className="px-0">
                <Feed items={d.recent} today={d.today} />
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
