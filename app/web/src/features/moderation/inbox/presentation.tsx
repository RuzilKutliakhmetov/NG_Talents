import {
  Archive,
  Clock,
  Repeat2,
  Undo2,
  CircleCheck,
  CircleX,
  Pause,
} from "lucide-react";
import type { Entry } from "../queue-state";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export const tabs = {
  ALL: "Все",
  FIRST: "На проверке",
  REPEAT: "Повторная проверка",
  REVISION: "На доработке",
  PUBLISHED: "Опубликованные",
  REJECTED: "Отклонённые",
  UNPUBLISHED: "Снятые с публикации",
};
const styles = {
  FIRST: [Clock, 1, "На проверке"],
  REPEAT: [Repeat2, 2, "Повторная проверка"],
  REVISION: [Undo2, 3, "На доработке"],
  PUBLISHED: [CircleCheck, 4, "Опубликована"],
  REJECTED: [CircleX, 5, "Отклонена"],
  UNPUBLISHED: [Archive, 6, "Снята с публикации"],
  ARCHIVED: [Archive, 6, "В архиве"],
  CLOSED: [Archive, 6, "Закрыта"],
  PAUSED: [Pause, 6, "Приостановлена"],
} as const;
export function Status({ group }: { group: Entry["group"] }) {
  const [Icon, color, text] = styles[group];
  return (
    <Badge variant="outline" className={"vm-tag vm-c" + color}>
      <Icon />
      {text}
    </Badge>
  );
}
export function Company({ name }: { name: string }) {
  return (
    <Avatar className="vm-logo vm-c2" aria-hidden>
      <AvatarFallback>{name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0])
        .join("")
        .toUpperCase()}</AvatarFallback>
    </Avatar>
  );
}
export function date(value?: string | null) {
  return value
    ? new Date(value).toLocaleString("ru-RU", {
        timeZone: "Asia/Yekaterinburg",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
}
export function elapsed(value: string | undefined, time: number) {
  if (!value) return "—";
  const mins = Math.max(0, Math.floor((time - Date.parse(value)) / 60000));
  return mins >= 1440
    ? Math.floor(mins / 1440) + " д " + Math.floor((mins % 1440) / 60) + " ч"
    : mins >= 60
      ? Math.floor(mins / 60) + " ч " + (mins % 60) + " мин"
      : mins + " мин";
}
export const shortWarning: Record<string, string> = {
  CONTACT: "Контакты в тексте",
  LINK: "Внешняя ссылка",
  FRAUD: "Проверить условия",
  SALARY: "Проверить оплату",
  LEXICON: "Проверить текст",
  DISCRIMINATION: "Проверить требования",
  DUPLICATE: "Возможный дубль",
};
