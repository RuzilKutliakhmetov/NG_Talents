"use client";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { normalizeApiError } from "@/lib/api/api-error";
import {
  formatSalary,
  getRegionLabel,
  getEmploymentLabel,
} from "@/features/vacancies/lib";
import { useModerationVacancy } from "../hooks";
import type { ReviewVacancy } from "../types";

import { Company, Status, date } from "./presentation";

type Rules = {
  checklist: string[];
  reasons: Record<string, Record<string, string>>;
};
const questions: Record<string, string> = {
  title: "Заголовок соответствует описанию",
  description: "Описание заполнено",
  requirements: "Требования проверены",
  conditions: "Условия проверены",
  materials: "Запрещённых материалов нет",
  fraud: "Признаков мошенничества нет",
  employer: "Работодатель проверен",
};
const outcomes = {
  APPROVE: ["approve", "Опубликовать", 4],
  RETURN_FOR_REVISION: ["return-for-revision", "На доработку", 3],
  REJECT: ["reject", "Отклонить", 5],
} as const;
type Decision = keyof typeof outcomes;
type Command = {
  path: string;
  payload?: Record<string, unknown>;
  patch?: boolean;
  final?: boolean;
};
export function ReviewDialog({ id, close }: { id: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const query = useModerationVacancy(id);
  const [dirty, protect] = useState(false),
    [busy, lock] = useState(false);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function cancel() {
    if (
      !busy &&
      (!dirty || window.confirm("Закрыть без сохранения комментария?"))
    )
      close();
  }
  return (
    <dialog
      ref={ref}
      aria-label="Заявка на вакансию"
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
    >
      <div className="vm-line">
        <button disabled={busy} onClick={cancel}>
          <ChevronLeft />К очереди
        </button>
        <button disabled={busy} aria-label="Закрыть" onClick={cancel}>
          <X />
        </button>
      </div>
      {query.isPending && <p role="status">Загрузка заявки…</p>}
      {query.isError && (
        <p role="alert">
          Не удалось обновить заявку.{" "}
          <button onClick={() => query.refetch()}>Повторить</button>
        </p>
      )}
      {query.data && (
        <Review
          v={query.data}
          stale={query.isError}
          close={close}
          protect={protect}
          lock={lock}
        />
      )}
    </dialog>
  );
}
function Review({
  v,
  stale,
  close,
  protect,
  lock,
}: {
  v: ReviewVacancy;
  stale: boolean;
  close: () => void;
  protect: (value: boolean) => void;
  lock: (value: boolean) => void;
}) {
  const client = useQueryClient();
  const [comment, setComment] = useState(""),
    [choice, choose] = useState<Decision | null>(null),
    [reason, select] = useState("");
  const [failure, fail] = useState("");
  const [stamp, remember] = useState("");
  const retryKey = useRef({ key: "", id: "" });
  const r = v.round,
    actions = v.availableActions;
  const owner = actions.includes("RELEASE");
  const active = ["FIRST", "REPEAT"].includes(v.group);
  const rules = useQuery({
    queryKey: ["moderation", "rules"],
    queryFn: async () =>
      (await apiClient.get<Rules>("/moderation/vacancies/rules")).data,
    enabled: owner,
    retry: false,
  });
  const answers = Array.isArray(r?.answers) ? r.answers : [];
  const ready =
    rules.data?.checklist.every((k) => answers.includes(k)) &&
    v.previousIssues.every((x) => x.resolved);
  const name = v.employer.shortName || v.employer.legalName;
  const write = useMutation({
    retry: false,
    mutationFn: async ({ path, payload, patch }: Command) => {
      if (!r) throw Error("Нет активной заявки");
      const url =
        "/moderation/vacancies/" + encodeURIComponent(v.id) + "/" + path;
      const body = { roundId: r.id, version: r.version, ...payload };
      if (patch) {
        await apiClient.patch(url, body);
        return;
      }
      const key = JSON.stringify([path, body]);
      if (retryKey.current.key !== key)
        retryKey.current = { key, id: crypto.randomUUID() };
      await apiClient.post(url, { ...body, requestId: retryKey.current.id });
    },
    onMutate: () => {
      lock(true);
      fail("");
    },
    onSuccess: async (_, cmd) => {
      choose(null);
      select("");
      const keys = cmd.final
        ? [
            "moderation",
            "vacancies",
            "employer",
            "public-employer",
            "notifications",
            "candidate",
            "applications",
          ]
        : ["moderation"];
      await Promise.all(
        keys.map((key) => client.invalidateQueries({ queryKey: [key] })),
      );
      if (cmd.final) {
        toast.success("Решение сохранено");
        close();
      }
    },
    onError: async (error) => {
      const e = normalizeApiError(error);
      if (e.statusCode === 409) {
        choose(null);
        select("");
        fail("Заявка изменилась. Сверьте данные перед повторным решением.");
      } else fail(e.message);
      await client.invalidateQueries({ queryKey: ["moderation"] });
    },
    onSettled: () => lock(false),
  });
  const currentStamp = r ? r.id + ":" + r.version : "";
  const changed = !!choice && currentStamp !== stamp;
  const disabled = stale || write.isPending || changed;
  function decide(action: Decision) {
    remember(currentStamp);
    choose(action);
    select("");
    fail("");
  }
  return (
    <>
      <div className="vm-row">
        <Company name={name} />
        <div>
          {v.id.slice(0, 8)} · {name}
          <h2>{v.title}</h2>
        </div>
      </div>
      <Status group={v.group} />
      {changed && (
        <p role="alert">
          Заявка обновилась. Проверьте изменения и выберите решение заново.{" "}
          <button onClick={() => choose(null)}>К проверке</button>
        </p>
      )}
      <div className="vm-fields">
        {Object.entries({
          Город: v.locationCity,
          Регион: getRegionLabel(v.locationRegion),
          Зарплата: formatSalary(v.salaryMin, v.salaryMax, v.currency),
          Занятость: getEmploymentLabel(v.employmentType),
          Поступила: date(r?.submittedAt),
          Исполнитель: owner
            ? "Вы"
            : r?.assignedTo
              ? [r.assignedTo.firstName, r.assignedTo.lastName]
                  .filter(Boolean)
                  .join(" ") || "Назначен"
              : "Не назначен",
        }).map(([label, value]) => (
          <div key={label}>
            {label}
            <strong>{value || "—"}</strong>
          </div>
        ))}
      </div>
      {!v.warnings ? (
        <p>Нет данных об автоматической проверке</p>
      ) : (
        v.warnings.map((w) => (
          <div className="vm-alert" key={w.field + w.type}>
            <TriangleAlert />
            {w.message}
          </div>
        ))
      )}
      <details className="vm-copy">
        <summary>Описание и условия вакансии</summary>
        {Object.entries({
          Описание: v.description,
          Обязанности: v.responsibilities,
          Требования: v.requirementsText,
          Условия: v.conditions,
          График: v.schedule,
          "Ответ работодателя": r?.employerReply,
        }).map(
          ([label, value]) =>
            value && (
              <p key={label}>
                <strong>{label}</strong>
                {value}
              </p>
            ),
        )}
      </details>
      {failure && <p role="alert">{failure}</p>}
      {active && actions.includes("START_MODERATION") && (
        <button
          className="vm-btn vm-blue"
          disabled={disabled}
          onClick={() => write.mutate({ path: "start" })}
        >
          Взять в работу
        </button>
      )}
      {active && owner && (
        <>
          {rules.isError && (
            <button onClick={() => rules.refetch()}>
              Повторить загрузку правил проверки
            </button>
          )}
          <details className="vm-copy">
            <summary>
              Проверка перед публикацией · {answers.length} из{" "}
              {rules.data?.checklist.length ?? "…"}
            </summary>
            {rules.data?.checklist.map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={answers.includes(k)}
                  disabled={disabled}
                  onChange={(e) =>
                    write.mutate({
                      path: "checklist",
                      patch: true,
                      payload: {
                        answers: e.target.checked
                          ? [...answers, k]
                          : answers.filter((a) => a !== k),
                      },
                    })
                  }
                />{" "}
                {questions[k] || k}
              </label>
            ))}
            {v.previousIssues.map((issue) => (
              <label key={issue.id}>
                <input
                  disabled={disabled}
                  type="checkbox"
                  checked={!!issue.resolved}
                  onChange={(e) =>
                    write.mutate({
                      path: "issues/" + issue.id,
                      patch: true,
                      payload: { resolved: e.target.checked },
                    })
                  }
                />{" "}
                Исправлено · {issue.quote} — {issue.comment}
              </label>
            ))}
          </details>
          {!choice ? (
            <div className="vm-actions">
              {(Object.keys(outcomes) as Decision[]).map(
                (action) =>
                  actions.includes(action) && (
                    <button
                      key={action}
                      disabled={
                        disabled ||
                        !rules.data ||
                        (action === "APPROVE" && !ready)
                      }
                      className={"vm-btn vm-act" + outcomes[action][2]}
                      onClick={() => decide(action)}
                    >
                      {outcomes[action][1]}
                    </button>
                  ),
              )}
              <button
                disabled={disabled}
                onClick={() => {
                  if (
                    !comment ||
                    confirm("Освободить заявку и удалить черновик комментария?")
                  ) {
                    setComment("");
                    protect(false);
                    write.mutate({ path: "release" });
                  }
                }}
              >
                Освободить
              </button>
            </div>
          ) : (
            <form
              className="vm-confirm"
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  disabled ||
                  !actions.includes(choice) ||
                  (choice === "APPROVE"
                    ? !ready
                    : !reason || comment.trim().length < 3)
                )
                  return;
                write.mutate({
                  path: outcomes[choice][0],
                  final: true,
                  payload:
                    choice === "APPROVE"
                      ? {}
                      : { reasons: [reason], comment: comment.trim() },
                });
              }}
            >
              <h3>{outcomes[choice][1]}?</h3>
              {choice === "APPROVE" ? (
                <p>Вакансия станет доступна кандидатам.</p>
              ) : (
                <>
                  <label>
                    Причина
                    <select
                      className="vm-btn"
                      required
                      value={reason}
                      onChange={(e) => select(e.target.value)}
                    >
                      <option value="">Выберите причину</option>
                      {Object.entries(rules.data?.reasons[choice] ?? {}).map(
                        ([key, title]) => (
                          <option key={key} value={key}>
                            {title}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                  <label>
                    Комментарий работодателю
                    <textarea
                      required
                      minLength={3}
                      maxLength={2000}
                      value={comment}
                      onChange={(e) => {
                        setComment(e.target.value);
                        protect(!!e.target.value.trim());
                      }}
                    />
                  </label>
                </>
              )}
              <div className="vm-actions">
                <button
                  type="button"
                  disabled={write.isPending}
                  onClick={() => choose(null)}
                >
                  Назад
                </button>
                <button
                  className={"vm-btn vm-act" + outcomes[choice][2]}
                  disabled={
                    disabled ||
                    !actions.includes(choice) ||
                    (choice === "APPROVE"
                      ? !ready
                      : !reason || comment.trim().length < 3)
                  }
                >
                  Подтвердить
                </button>
              </div>
            </form>
          )}
        </>
      )}
      {!owner && comment && (
        <label>
          Сохранённый текст комментария
          <textarea readOnly value={comment} />
        </label>
      )}
      {write.isPending && <p role="status">Сохранение…</p>}
    </>
  );
}
