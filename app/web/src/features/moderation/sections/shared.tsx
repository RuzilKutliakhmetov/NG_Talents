import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Undo2,
  Archive,
  History,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { authStore } from "@/features/auth/store";
import { normalizeApiError } from "@/lib/api/api-error";
import { date } from "../inbox/presentation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export type Paged<T> = {
  items: T[];
  meta: { total: number; totalPages: number; page: number; limit: number };
};
export const actions = {
  APPROVE: "Опубликовано",
  RETURN_FOR_REVISION: "На доработку",
  REJECT: "Отклонено",
  UNPUBLISH: "Снято с публикации",
  SUBMIT: "Подано на проверку",
  RESUBMIT: "Повторная подача",
  START_MODERATION: "Взято в работу",
  RELEASE: "Освобождено",
  REASSIGN: "Переназначено",
};
export type AuditEvent = {
  id: string;
  vacancyId: string;
  roundId: string | null;
  action: keyof typeof actions;
  actor: { firstName: string | null; lastName: string | null };
  createdAt: string;
  vacancy: { title: string };
  comment: string | null;
};
const eventIcons: Partial<Record<AuditEvent["action"], typeof History>> = {
  APPROVE: CheckCircle2,
  RETURN_FOR_REVISION: Undo2,
  REJECT: XCircle,
  UNPUBLISH: Archive,
};
export function useSection<T>(resource: string, params: URLSearchParams) {
  const user = authStore((s) => s.user?.id);
  return useQuery({
    queryKey: ["moderation", "sections", resource, user, params.toString()],
    enabled: !!user,
    refetchInterval: 30000,
    retry: false,
    queryFn: async ({ signal }) =>
      (await apiClient.get<T>("/moderation/" + resource, { params, signal }))
        .data,
  });
}
export function Feedback({ query }: { query: UseQueryResult<unknown> }) {
  if (query.isPending)
    return (
      <Card role="status" className="p-4 text-sm text-muted-foreground">
        Загрузка…
      </Card>
    );
  if (query.isError)
    return (
      <Card
        role="alert"
        className="flex-row flex-wrap items-center justify-between gap-3 p-4 text-sm"
      >
        <p>
          {normalizeApiError(query.error).message}{" "}
          {query.data != null && "Показаны данные последней успешной загрузки."}
        </p>
        <Button variant="outline" size="sm" onClick={() => query.refetch()}>
          Повторить
        </Button>
      </Card>
    );
  return null;
}
export function Pagination({
  root,
  meta,
}: {
  root: string;
  meta: Paged<unknown>["meta"];
}) {
  const search = useSearchParams();
  function link(page: number) {
    const p = new URLSearchParams(search);
    p.set("page", String(page));
    return root + "?" + p;
  }
  if (meta.totalPages <= 1 && meta.page === 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm">
      <span className="text-muted-foreground">Всего {meta.total}</span>
      <div className="flex items-center gap-2">
        {meta.page > 1 && (
          <Button
            variant="outline"
            size="icon"
            render={
              <Link
                href={link(Math.max(1, Math.min(meta.page - 1, meta.totalPages)))}
                aria-label="Назад"
              />
            }
          >
            <ChevronLeft />
          </Button>
        )}
        <span className="tabular-nums">
          {meta.page} / {Math.max(1, meta.totalPages)}
        </span>
        {meta.page < meta.totalPages && (
          <Button
            variant="outline"
            size="icon"
            render={<Link href={link(meta.page + 1)} aria-label="Далее" />}
          >
            <ChevronRight />
          </Button>
        )}
      </div>
    </div>
  );
}
export function shortDate(value: string) {
  return new Date(value).toLocaleDateString("ru-RU", {
    timeZone: "Asia/Yekaterinburg",
    day: "numeric",
    month: "short",
  });
}
export function businessDay(time: number) {
  return new Date(time + 5 * 3600000).toISOString().slice(0, 10);
}
export function Feed({
  items,
  today,
  comments = false,
}: {
  items: AuditEvent[];
  today: string;
  comments?: boolean;
}) {
  if (!items.length)
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        За этот период действий нет
      </p>
    );
  return (
    <>
      {items.map((e) => {
        const Icon = eventIcons[e.action] ?? History;
        const tone =
          e.action === "APPROVE"
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : e.action === "REJECT"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : e.action === "RETURN_FOR_REVISION"
                ? "border-amber-200 bg-amber-50 text-amber-700"
                : "border-border bg-muted text-muted-foreground";
        const same = businessDay(Date.parse(e.createdAt)) === today;
        const author =
          [e.actor.firstName, e.actor.lastName].filter(Boolean).join(" ") ||
          "Пользователь без имени";
        return (
          <Link
            key={e.id}
            className="group flex w-full flex-wrap items-start gap-3 border-b py-3 text-sm text-foreground last:border-0 hover:bg-muted/50 focus-visible:outline-none"
            href={
              "/moderator/inbox?preview=" +
              encodeURIComponent(e.vacancyId) +
              (e.roundId ? "&roundId=" + encodeURIComponent(e.roundId) : "")
            }
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
              <Icon />
            </span>
            <div className="min-w-0 flex-1">
              <strong className="block truncate font-medium text-foreground">
                {e.vacancy.title}
              </strong>
              <span className="text-muted-foreground">{author}</span>
              {comments && e.comment && (
                <span className="mt-1 block whitespace-pre-wrap text-xs text-muted-foreground">
                  {e.comment}
                </span>
              )}
            </div>
            <Badge variant="outline" className={tone}>
              {actions[e.action]}
            </Badge>
            <time
              className="ml-auto shrink-0 text-xs text-muted-foreground"
              dateTime={e.createdAt}
              title={date(e.createdAt)}
            >
              {same
                ? new Date(e.createdAt).toLocaleTimeString("ru-RU", {
                    timeZone: "Asia/Yekaterinburg",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : shortDate(e.createdAt)}
            </time>
          </Link>
        );
      })}
    </>
  );
}
