import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ChevronRight, Search, ListFilter, Info } from "lucide-react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Feed,
  Feedback,
  Pagination,
  actions,
  businessDay,
  useSection,
  type Paged,
  type AuditEvent,
} from "./shared";
type Employer = {
  id: string;
  legalName: string;
  shortName?: string | null;
  visible: number;
  inn: string;
  verificationStatus: string;
  active: number;
  previouslyRejected: number;
  verifiedAt: string | null;
  address: string | null;
  website: string | null;
  description: string | null;
  email: string | null;
  phone: string | null;
};
const verification: Record<string, string> = {
  VERIFIED: "Подтверждена",
  PENDING: "Ожидает проверки",
  REJECTED: "Отклонена",
  NOT_VERIFIED: "Не подтверждена",
  REQUIRES_ATTENTION: "Требует внимания",
};
const employers = "/moderator/employers",
  audit = "/moderator/audit";
const companyQueue = (id: string) => "/moderator/inbox?employerId=" + id;
export function Employers() {
  const p = useSearchParams();
  const params = new URLSearchParams(p);
  if (!params.has("limit")) params.set("limit", "10");
  const query = useSection<Paged<Employer>>("employers", params);
  const data = query.data;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Работодатели</h1>
        <form
          key={p.toString()}
          action={employers}
          className="flex w-full max-w-sm items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const term = String(
              new FormData(e.currentTarget).get("search") || "",
            ).trim();
            window.history.pushState(
              null,
              "",
              term
                ? employers + "?search=" + encodeURIComponent(term)
                : employers,
            );
          }}
        >
          <Input
            aria-label="Название или ИНН"
            name="search"
            defaultValue={p.get("search") || ""}
            maxLength={200}
            placeholder="Название или ИНН"
          />
          <Button type="submit" variant="outline" size="icon" aria-label="Искать">
            <Search />
          </Button>
          {p.has("search") && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href={employers} />}
            >
              Сбросить
            </Button>
          )}
        </form>
      </div>
      <Feedback query={query} />
      {data && (
        <Card className="mt-4 p-4">
          <CardContent className="gap-0 px-0">
          {!data.items.length && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Компании не найдены
            </p>
          )}
          {data.items.map((e) => (
            <div
              key={e.id}
              className="flex items-center gap-3 border-b py-3 last:border-0"
            >
              <Link
                className="flex min-w-0 flex-1 items-center gap-3 text-foreground hover:bg-muted/50"
                href={companyQueue(e.id)}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-violet-100 text-sm font-semibold text-violet-700">
                  {(e.shortName || e.legalName)
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((word) => word[0])
                    .join("")
                    .toUpperCase()}
                </span>
                <strong className="min-w-0 flex-1 truncate font-medium">
                  {e.shortName || e.legalName}
                </strong>
                <Badge variant="secondary" title="Вакансии, доступные модератору">
                  {e.visible}
                </Badge>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
              <Button
                variant="ghost"
                size="icon"
                aria-label={"Профиль " + e.legalName}
                title="Профиль компании"
                nativeButton={false}
                render={<Link href={employers + "/" + e.id} />}
              >
                <Info className="size-4" />
              </Button>
            </div>
          ))}
          <Pagination root={employers} meta={data.meta} />
          </CardContent>
        </Card>
      )}
    </>
  );
}
export function Profile({ id }: { id: string }) {
  const query = useSection<Employer>(
    "employers/" + encodeURIComponent(id),
    new URLSearchParams(),
  );
  const e = query.data;
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        nativeButton={false}
        render={<Link href={employers} />}
        className="mb-2"
      >
        Все работодатели
      </Button>
      <Feedback query={query} />
      {e && (
        <>
          <h1 className="mb-4 text-2xl font-semibold tracking-tight">
            {e.legalName}
          </h1>
          <Card>
            <CardHeader>
              <CardTitle>Данные работодателя</CardTitle>
              <CardDescription>
                Информация о компании и её активности
              </CardDescription>
            </CardHeader>
            <CardContent className="gap-4">
              {e.description && (
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {e.description}
                </p>
              )}
            <div className="grid gap-3 rounded-lg bg-muted/50 p-4 sm:grid-cols-2">
              {Object.entries({
                ИНН: e.inn,
                Верификация:
                  verification[e.verificationStatus] || e.verificationStatus,
                "Дата подтверждения": e.verifiedAt
                  ? new Date(e.verifiedAt).toLocaleDateString("ru-RU")
                  : null,
                Опубликовано: e.active,
                "Ранее отклонено": e.previouslyRejected,
                Адрес: e.address,
                Телефон: e.phone,
                Сайт: e.website,
                Почта: e.email,
              }).map(([label, value]) => (
                <div key={label} className="grid gap-1 text-xs text-muted-foreground">
                  <span>{label}</span>
                  <strong className="break-all text-sm font-medium text-foreground">
                    {value ?? "—"}
                  </strong>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button nativeButton={false} render={<Link href={companyQueue(id)} />}>
                Вакансии компании · {e.visible}
              </Button>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href={audit + "?employerId=" + id} />}
              >
                История действий
              </Button>
            </div>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
const fields = {
  from: "С",
  to: "По",
  actorId: "ID автора",
  employerId: "ID компании",
  vacancyId: "ID вакансии",
};
export function Journal() {
  const search = useSearchParams();
  const params = new URLSearchParams(search);
  if (!params.has("limit")) params.set("limit", "18");
  const query = useSection<Paged<AuditEvent>>("audit", params);
  const data = query.data;
  const filter =
    params.get("action") ||
    (params.get("reviewsOnly") === "true"
      ? "reviews"
      : params.get("decisionsOnly") === "true"
        ? "decisions"
        : "");
  const caption =
    filter === "reviews"
      ? "Решения по заявкам"
      : filter === "decisions"
        ? "Все решения"
        : Object.prototype.hasOwnProperty.call(actions, filter)
          ? actions[filter as keyof typeof actions]
          : "";
  const active = !!filter || Object.keys(fields).some((k) => params.has(k));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          История действий
        </h1>
        <details key={search.toString()} className="group relative">
          <summary className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium shadow-xs hover:bg-muted [&::-webkit-details-marker]:hidden">
            <ListFilter className="size-4" />
            Фильтры
          </summary>
          <form
            action={audit}
            onSubmit={(e) => {
              const fd = new FormData(e.currentTarget);
              const value = String(fd.get("filter") || "");
              fd.delete("filter");
              if (value === "reviews") fd.set("reviewsOnly", "true");
              else if (value === "decisions") fd.set("decisionsOnly", "true");
              else if (value && value !== "all") fd.set("action", value);
              e.preventDefault();
              if (
                fd.get("from") &&
                fd.get("to") &&
                String(fd.get("from")) > String(fd.get("to"))
              ) {
                toast.error("Начало периода не может быть позже окончания");
                return;
              }
              e.currentTarget.closest("details")?.removeAttribute("open");
              const p = new URLSearchParams();
              fd.forEach((v, k) => {
                if (String(v).trim()) p.set(k, String(v).trim());
              });
              window.history.pushState(null, "", audit + "?" + p);
            }}
            className="absolute right-0 top-full z-50 mt-2 hidden w-[min(22rem,90vw)] gap-3 rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg group-open:grid"
          >
            {Object.entries(fields).map(([key, title]) => (
              <label key={key} className="grid gap-1 text-sm">
                {title}
                <Input
                  type={key === "from" || key === "to" ? "date" : "text"}
                  name={key}
                  defaultValue={params.get(key) || ""}
                />
              </label>
            ))}
            <label className="grid gap-1 text-sm">
              Действие
              <Select name="filter" defaultValue={filter || "all"}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все действия</SelectItem>
                  <SelectItem value="reviews">Решения по заявкам</SelectItem>
                  <SelectItem value="decisions">Все решения</SelectItem>
                {Object.entries(actions).map(([k, label]) => (
                  <SelectItem key={k} value={k}>
                    {label}
                  </SelectItem>
                ))}
                </SelectContent>
              </Select>
            </label>
            <Button type="submit">Применить</Button>
          </form>
        </details>
      </div>
      {active && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {caption && <Badge variant="secondary">{caption}</Badge>}
          {Object.entries(fields).map(
            ([k, label]) =>
              params.has(k) && (
                <Badge key={k} variant="outline">
                  {label} {params.get(k)}
                </Badge>
              ),
          )}
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href={audit} />}
          >
            Сбросить
          </Button>
        </div>
      )}
      <Feedback query={query} />
      {data && (
        <Card className="mt-4 p-4">
          <CardContent className="gap-0 px-0">
            <Feed
              today={businessDay(query.dataUpdatedAt)}
              items={data.items}
              comments
            />
            <Pagination root={audit} meta={data.meta} />
          </CardContent>
        </Card>
      )}
    </>
  );
}
