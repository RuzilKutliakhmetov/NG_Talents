import { useModeratorPreferences } from "./components/moderator-settings";
import { useSearchParams } from "next/navigation";
/** Canonical moderation queue route. */
export const root = "/moderator/inbox";
export const groups = {
  FIRST: "На проверке",
  REPEAT: "Повторно",
  REVISION: "На доработке",
  PUBLISHED: "Опубликованы",
  REJECTED: "Отклонены",
  UNPUBLISHED: "Сняты с публикации",
  PAUSED: "Приостановлены",
  CLOSED: "Закрыты",
  ARCHIVED: "В архиве",
};
export type Warning = {
  type: string;
  severity: string;
  message: string;
  field: string;
};
export type Entry = {
  warnings?: Warning[] | null;
  id: string;
  title: string;
  status: string;
  group: keyof typeof groups;
  employer: { shortName: string | null; legalName: string; inn: string };
  locationRegion: string;
  locationCity: string | null;
  employmentType: string;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
  availableActions: string[];
  round: {
    number: number;
    submittedAt: string;
    assignedTo: { firstName: string | null; lastName: string | null } | null;
    leaseUntil: string | null;
  } | null;
};
export type QueueResult = {
  items: Entry[];
  counts: Record<string, number>;
  meta: { page: number; total: number; totalPages: number; limit: number };
};
export function useListState() {
  const search = useSearchParams();
  const { prefs } = useModeratorPreferences();
  const params = new URLSearchParams({
    limit: String(prefs.limit),
    scope: search.get("scope") === "queue" ? "queue" : "all",
  });
  for (const k of [
    "search",
    "group",
    "status",
    "locationRegion",
    "employmentType",
    "from",
    "to",
    "direction",
    "employerId",
    "page",
    "limit",
  ]) {
    const value = search.get(k);
    if (value) params.set(k, value);
  }
  function href(change: Record<string, string> = {}, id?: string) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(change)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    return root + (id ? "/" + encodeURIComponent(id) : "") + "?" + next;
  }
  return {
    params,
    href,
    focus: search.get("focus"),
    complete: search.has("complete"),
    linked: search.has("scope"),
  };
}
