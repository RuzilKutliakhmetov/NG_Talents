"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { diffWordsWithSpace } from "diff";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiClient } from "@/lib/api/client";
import { authStore } from "@/features/auth/store";
import {
  getRegionLabel,
  getEmploymentLabel,
  getWorkFormatLabel,
  getRequirementLabel,
  getCertificationLabel,
} from "@/features/vacancies/lib";

export const fieldNames: Record<string, string> = {
  title: "Название",
  description: "Описание",
  responsibilities: "Обязанности",
  requirementsText: "Требования",
  conditions: "Условия",
  schedule: "График",
  locationAddress: "Адрес",
  salaryMin: "Зарплата от",
  salaryMax: "Зарплата до",
  currency: "Валюта",
  salaryGross: "До вычета налогов",
  employmentType: "Занятость",
  workFormat: "Формат",
  locationRegion: "Регион",
  locationCity: "Город",
  housingProvided: "Жильё",
  flightProvided: "Перелёт",
  travelProvided: "Проезд",
  medicalInsurance: "Страховка",
  requirements: "Структурированные требования",
  certifications: "Сертификаты",
  attachments: "Вложения",
};
type Snapshot = Record<string, unknown>;
type Round = {
  number: number;
  submittedAt: string | null;
  submittedBy: {
    firstName: string | null;
    lastName: string | null;
    id: string;
  } | null;
  employerReply: string | null;
  snapshot: Snapshot | null;
  issues: {
    id: string;
    quote: string;
    comment: string;
    visibleToEmployer: boolean;
    resolved: boolean | null;
  }[];
};
export type Pair = {
  base: Round | null;
  target: Round | null;
  changedFields: string[] | null;
};
function display(key: string, value: unknown): string {
  if (value == null) return "";
  if (typeof value === "boolean") return value ? "Да" : "Нет";
  if (Array.isArray(value))
    return value
      .map((item) => {
        if (!item || typeof item !== "object") return String(item);
        const { type, name, description, required } = item;
        const label =
          key === "certifications"
            ? getCertificationLabel(type)
            : key === "requirements"
              ? getRequirementLabel(type)
              : type;
        return (
          [
            name ?? item.fileName,
            label ?? type,
            description,
            typeof required === "boolean"
              ? required
                ? "Обязательно"
                : "Необязательно"
              : null,
            item.size != null ? item.size + " Б" : null,
            item.id,
          ]
            .filter(Boolean)
            .join(" · ") || JSON.stringify(item)
        );
      })
      .join("\n");
  if (typeof value === "string") {
    if (key === "locationRegion") return getRegionLabel(value) || value;
    if (key === "employmentType") return getEmploymentLabel(value) || value;
    if (key === "workFormat") return getWorkFormatLabel(value) || value;
  }
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}
function Caption({ round }: { round: Round }) {
  const user = round.submittedBy;
  return (
    <div className="space-y-1 rounded-xl bg-muted p-3 text-sm">
      <b>Раунд {round.number}</b>
      <p>
        {round.submittedAt
          ? new Date(round.submittedAt).toLocaleString("ru-RU")
          : "Дата неизвестна"}{" "}
        ·{" "}
        {user
          ? [user.firstName, user.lastName].filter(Boolean).join(" ") || user.id
          : "Автор неизвестен"}
      </p>
      {round.employerReply && (
        <p className="whitespace-pre-wrap">
          Ответ работодателя — {round.employerReply}
        </p>
      )}
      {round.issues.map((x) => (
        <p className="border-t pt-2" key={x.id}>
          {!x.visibleToEmployer
            ? "Внутреннее"
            : x.resolved == null
              ? "Не проверено"
              : x.resolved
                ? "Исправлено"
                : "Не исправлено"}{" "}
          · «{x.quote}» — {x.comment}
        </p>
      ))}
    </div>
  );
}
function Difference({
  field,
  a,
  b,
}: {
  field: string;
  a: unknown;
  b: unknown;
}) {
  const old = display(field, a),
    current = display(field, b);
  const chunks = diffWordsWithSpace(old, current, { maxEditLength: 500 }) ?? [
    { removed: true, added: false, value: old },
    { added: true, removed: false, value: current },
  ];
  return (
    <div className="border-t pt-3">
      <h3 className="mb-2 font-semibold">{fieldNames[field] || field}</h3>
      <div className="grid gap-3 whitespace-pre-wrap md:grid-cols-2">
        <div>
          <small className="block text-muted-foreground">Было</small>
          {old
            ? chunks.map((part, i) =>
                part.added ? null : part.removed ? (
                  <del key={i} className="bg-rose-100 text-rose-950">
                    {part.value}
                  </del>
                ) : (
                  part.value
                ),
              )
            : "—"}
        </div>
        <div>
          <small className="block text-muted-foreground">Стало</small>
          {current
            ? chunks.map((part, i) =>
                part.removed ? null : part.added ? (
                  <ins key={i} className="bg-emerald-100 text-emerald-950">
                    {part.value}
                  </ins>
                ) : (
                  part.value
                ),
              )
            : "—"}
        </div>
      </div>
    </div>
  );
}
export function Comparison({ latest, id }: { latest: Pair; id: string }) {
  const actor = authStore((s) => s.user?.id);
  const [only, filter] = useState(true);
  const [pair, setPair] = useState<{ base: number; target: number } | null>(
    null,
  );
  const query = useQuery({
    queryKey: ["moderation", "versions", actor, id, pair],
    enabled: !!pair,
    retry: false,
    queryFn: async () =>
      (
        await apiClient.get<Pair>("/moderation/vacancies/" + id + "/versions", {
          params: pair,
        })
      ).data,
  });
  const result = pair ? query.data : latest;
  const a = result?.base,
    b = result?.target,
    changed = result?.changedFields;
  const max = latest.target?.number ?? 1;
  return (
    <Card className="min-w-0 gap-4 p-4 text-sm wrap-anywhere">
      {max > 2 && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            setPair({
              base: Number(form.get("base")),
              target: Number(form.get("target")),
            });
          }}
        >
          {(["base", "target"] as const).map((key) => (
            <label key={key}>
              {key === "base" ? "Было" : "Стало"}
              <input
                name={key}
                type="number"
                className="ml-1 w-20 rounded-lg border p-2"
                min={key === "base" ? 1 : 2}
                max={key === "base" ? max - 1 : max}
                required
                defaultValue={
                  key === "base" ? (latest.base?.number ?? max - 1) : max
                }
              />
            </label>
          ))}
          <Button size="sm" type="submit">
            Сравнить раунды
          </Button>
        </form>
      )}
      {pair && query.isPending ? (
        "Загрузка…"
      ) : pair && query.isError ? (
        <p role="alert">
          Проверьте номера и порядок раундов.{" "}
          <Button variant="outline" onClick={() => query.refetch()}>
            Повторить
          </Button>
        </p>
      ) : (
        <>
          <div className="grid gap-2 md:grid-cols-2">
            {a && <Caption round={a} />}
            {b && <Caption round={b} />}
          </div>
          {!a || !b || !a.snapshot || !b.snapshot || !changed ? (
            <p>
              {max === 1
                ? "Это первая подача. Предыдущей версии нет."
                : "Для одного из раундов снимок не сохранён. Сравнение недоступно."}
            </p>
          ) : (
            <>
              {b.number !== max && (
                <p className="bg-amber-50 p-2">
                  Просмотр истории. Решения справа относятся к текущему раунду{" "}
                  {max}.
                </p>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={only}
                  onChange={(e) => filter(e.target.checked)}
                />{" "}
                Только изменённые поля ({changed.length})
              </label>
              {only && !changed.length && (
                <p>Содержимое вакансии не изменилось.</p>
              )}
              {(only
                ? changed
                : Array.from(
                    new Set([
                      ...Object.keys(a.snapshot),
                      ...Object.keys(b.snapshot),
                    ]),
                  )
              ).map((key) => (
                <Difference
                  key={key}
                  field={key}
                  a={a.snapshot?.[key]}
                  b={b.snapshot?.[key]}
                />
              ))}
            </>
          )}
        </>
      )}
    </Card>
  );
}
