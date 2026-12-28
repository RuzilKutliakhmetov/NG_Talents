"use client";
import {useModeratorPreferences} from "./moderator-settings";

import { useListState } from "../queue-state";
import { useWorkspaceShadcn as useWorkspace } from "./moderator-workspace-shadcn";
import { useProtectDraft } from "./review-content";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { apiClient } from "@/lib/api/client";
import { normalizeApiError } from "@/lib/api/api-error";
import type { ReviewVacancy } from "../types";

const labels: Record<string, string> = {
  title: "Название соответствует содержанию",
  description: "Описание заполнено корректно",
  requirements: "Обязанности и требования проверены",
  conditions: "Условия работы указаны",
  materials: "Запрещённых материалов нет",
  fraud: "Признаков мошенничества нет",
  employer: "Работодатель проверен",
};
const decisions = {
  REJECT: ["reject", "Отклонить вакансию"],
  RETURN_FOR_REVISION: ["return-for-revision", "Вернуть на доработку"],
  UNPUBLISH: ["unpublish", "Снять с публикации"],
} as const;
type Decision = keyof typeof decisions;
type Rules = {
  checklist: string[];
  reasons: Record<Decision, Record<string, string>>;
};
type RequestData = {
  path: string;
  fields?: Record<string, unknown>;
  patch?: boolean;
  skip?: boolean;
};
export function ReviewPanel({
  vacancy: v,
  issueDirty,
}: {
  vacancy: ReviewVacancy;
  issueDirty: boolean;
}) {
  const {prefs}=useModeratorPreferences();
  const list = useListState(),
    workspace = useWorkspace();
  const r = v.round,
    actions = v.availableActions;
  const client = useQueryClient(),
    router = useRouter();
  const [approve, confirmApprove] = useState(false),
    [advanceNext, advanceTo] = useState(list.linked && workspace && prefs.advance),
    [conflict, setConflict] = useState(false);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [comment, setComment] = useState(""),
    [selected, select] = useState<string[]>([]);
  const [note, setNote] = useState<{ body: string; version: number } | null>(
    null,
  );
  const [error, fail] = useState("");
  const [pendingAnswers, setPendingAnswers] = useState<string[] | null>(null);
  const rules = useQuery({
    queryKey: ["moderation", "rules"],
    queryFn: async () =>
      (await apiClient.get<Rules>("/moderation/vacancies/rules")).data,
  });
  useProtectDraft(!!note || !!comment.trim());
  const root = "/moderation/vacancies/" + encodeURIComponent(v.id);
  const write = useMutation({
    retry: false,
    mutationFn: async ({ path, fields, patch }: RequestData) => {
      const stamp =
        path === "unpublish" || path === "request-correction"
          ? { updatedAt: v.updatedAt }
          : { roundId: r?.id, version: r?.version };
      const data = {
        ...stamp,
        ...fields,
        ...(patch || path === "renew"
          ? {}
          : { requestId: crypto.randomUUID() }),
      };
      const advance =
        workspace &&
        advanceNext &&
        ["approve", "reject", "return-for-revision", "release"].includes(path);
      const neighbor = advance
        ? await apiClient
            .get<{ nextAvailableId: string | null }>(root + "/neighbors", {
              params: list.params,
            })
            .then((res) => res.data)
            .catch(() => null)
        : undefined;
      await apiClient.request({
        url: root + "/" + path,
        method: patch ? "PATCH" : "POST",
        data,
      });
      return neighbor;
    },
    onSuccess: async (neighbor, cmd) => {
      fail("");
      setConflict(false);
      confirmApprove(false);
      if (cmd.path === "note") setNote(null);
      if (!cmd.patch && cmd.path !== "renew") {
        setDecision(null);
        setComment("");
        select([]);
      }
      if (cmd.patch || cmd.path === "renew") {
        await client.invalidateQueries({ queryKey: ["moderation", "detail"] });
      } else {
        await Promise.all([
          client.invalidateQueries({ queryKey: ["moderation"] }),
          client.invalidateQueries({ queryKey: ["employer", v.employerId] }),
          client.invalidateQueries({ queryKey: ["vacancies"] }),
          client.invalidateQueries({
            queryKey: ["public-employer", v.employerId],
          }),
          client.invalidateQueries({ queryKey: ["applications"] }),
          client.invalidateQueries({ queryKey: ["candidate"] }),
          client.invalidateQueries({ queryKey: ["notifications"] }),
        ]);
      }
      if (!cmd.patch || cmd.path === "note")
        toast.success("Изменения сохранены");
      if (neighbor?.nextAvailableId)
        router.replace(list.href({}, neighbor.nextAvailableId));
      else if (neighbor !== undefined || cmd.skip)
        router.replace(
          workspace
            ? list.href(neighbor && !cmd.skip ? { complete: "1" } : {})
            : "/moderator/inbox",
        );
    },
    onSettled: () => setPendingAnswers(null),
    onError: async (e) => {
      const { message, statusCode } = normalizeApiError(e);
      setConflict(statusCode === 409);
      if (statusCode === 409) {
        confirmApprove(false);
        setDecision(null);
      }
      fail(message);
      toast.error(message);
      await client.invalidateQueries({ queryKey: ["moderation"] });
    },
  });
  const { mutate, isPending, isError } = write;
  useEffect(() => {
    if (
      !note ||
      isPending ||
      isError ||
      note.version !== (r?.notes[0]?.version ?? 0) ||
      !actions.includes("RELEASE")
    )
      return;
    const timer = setTimeout(
      () =>
        mutate({
          path: "note",
          patch: true,
          fields: { body: note.body, noteVersion: note.version },
        }),
      850,
    );
    return () => clearTimeout(timer);
  }, [note, mutate, isPending, isError, actions, r?.notes]);
  const actor =
    v.lastDecision?.roundId === r?.id ? v.lastDecision?.actor : null;
  const nextOption = workspace && (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        checked={advanceNext}
        onChange={(e) => advanceTo(e.target.checked)}
      />
      Перейти к следующей вакансии
    </label>
  );
  const context = (
    <p className="font-semibold wrap-anywhere">
      {v.title} · {v.employer.shortName || v.employer.legalName}
    </p>
  );
  const answers =
    pendingAnswers ?? (Array.isArray(r?.answers) ? r.answers : []);
  const own = actions.includes("RELEASE");
  const noteRecord = r?.notes[0];
  const ready =
    rules.data?.checklist.every((k) => answers.includes(k)) &&
    v.previousIssues.every((x) => x.resolved === true);
  return (
    <Card className="gap-4 p-5">
      <h2 className="font-semibold">Проверка и решение</h2>
      {actor && (
        <p>
          Решение принял(а){" "}
          {[actor.firstName, actor.lastName].filter(Boolean).join(" ") ||
            actor.id}
        </p>
      )}
      {conflict && (
        <p role="alert">
          Состояние изменилось. Проверьте обновлённую карточку перед повтором.
        </p>
      )}
      {issueDirty && (
        <p role="status">
          Сохраните или очистите замечание перед завершением проверки.
        </p>
      )}
      {comment && !decision && (
        <div>
          Неотправленный комментарий
          <Textarea readOnly value={comment} />
          <Button onClick={() => setComment("")}>Отбросить</Button>
        </div>
      )}
      {note && note.version !== (noteRecord?.version ?? 0) && (
        <div>
          Заметка изменилась в другой сессии.
          <Textarea readOnly value={noteRecord?.body ?? ""} />
          <Button
            variant="outline"
            onClick={() => {
              if (window.confirm("Заменить новую версию вашим текстом?")) {
                write.reset();
                setNote({ ...note, version: noteRecord?.version ?? 0 });
              }
            }}
          >
            Использовать мой текст
          </Button>
        </div>
      )}
      {!own && note && (
        <div>
          Несохранённая заметка
          <Textarea readOnly value={note.body} />
          <Button onClick={() => setNote(null)}>Отбросить</Button>
        </div>
      )}
      {r?.assignedTo &&
        v.status === "MODERATION" &&
        !actions.includes("START_MODERATION") && (
          <p className="text-sm">
            Проверяет{" "}
            {[r.assignedTo.firstName, r.assignedTo.lastName]
              .filter(Boolean)
              .join(" ") || r.assignedTo.id}
            {r.leaseUntil &&
              " · до " + new Date(r.leaseUntil).toLocaleTimeString("ru-RU")}
          </p>
        )}
      {!actions.length && (
        <p className="text-sm text-muted-foreground">
          Доступен только просмотр.
        </p>
      )}
      {rules.isError && (
        <Button onClick={() => void rules.refetch()}>
          Повторить загрузку правил
        </Button>
      )}
      <fieldset
        disabled={write.isPending}
        className="grid min-w-0 gap-3 text-sm"
      >
        {actions.includes("START_MODERATION") && (
          <Button onClick={() => write.mutate({ path: "start" })}>
            Взять в работу
          </Button>
        )}
        {own && r && (
          <>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => write.mutate({ path: "renew" })}
              >
                Продлить
              </Button>
              <Button
                size="sm"
                disabled={!!note || issueDirty}
                variant="outline"
                onClick={() => {
                  if (
                    window.confirm(
                      "Освободить проверку и вернуться в очередь? Отметки чек-листа будут сброшены.",
                    )
                  )
                    write.mutate({ path: "release", skip: true });
                }}
              >
                Пропустить
              </Button>
            </div>
            {r.employerReply && (
              <p className="wrap-anywhere">
                Ответ работодателя · {r.employerReply}
              </p>
            )}
            {v.previousIssues.map((x) => (
              <div
                key={x.id}
                className="space-y-2 rounded-lg bg-muted p-3 wrap-anywhere"
              >
                <p>
                  «{x.quote}» — {x.comment}
                </p>
                <select
                  aria-label="Результат проверки замечания"
                  className="w-full rounded border bg-card p-2"
                  value={x.resolved === null ? "" : String(x.resolved)}
                  onChange={(e) =>
                    write.mutate({
                      path: "issues/" + x.id,
                      patch: true,
                      fields: { resolved: e.target.value === "true" },
                    })
                  }
                >
                  <option disabled value="">
                    Проверьте исправление
                  </option>
                  <option value="true">Исправлено</option>
                  <option value="false">Не исправлено</option>
                </select>
              </div>
            ))}
            {rules.data && (
              <>
                <b>
                  Проверено {answers.length} из {rules.data.checklist.length}
                </b>
                <progress
                  aria-label="Прогресс проверки"
                  className="w-full accent-primary"
                  value={answers.length}
                  max={rules.data.checklist.length}
                />
                {rules.data.checklist.map((k) => (
                  <label key={k} className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-1 accent-primary"
                      checked={answers.includes(k)}
                      onChange={() => {
                        const next = answers.includes(k)
                          ? answers.filter((x) => x !== k)
                          : [...answers, k];
                        setPendingAnswers(next);
                        write.mutate({
                          path: "checklist",
                          patch: true,
                          fields: { answers: next },
                        });
                      }}
                    />
                    {labels[k] ?? k}
                  </label>
                ))}
              </>
            )}
            <label>
              Личная заметка · видна только вам
              <Textarea
                maxLength={4000}
                value={note?.body ?? noteRecord?.body ?? ""}
                onChange={(e) =>
                  setNote({
                    body: e.target.value,
                    version: note?.version ?? noteRecord?.version ?? 0,
                  })
                }
              />
            </label>
            <span role="status" className="text-xs text-muted-foreground">
              {note
                ? isPending
                  ? "Сохранение…"
                  : isError
                    ? "Не сохранено"
                    : "Ожидание сохранения…"
                : noteRecord
                  ? "Сохранено"
                  : ""}
            </span>
            {note && (
              <>
                <Button
                  variant="secondary"
                  onClick={() =>
                    write.mutate({
                      path: "note",
                      patch: true,
                      fields: { body: note.body, noteVersion: note.version },
                    })
                  }
                >
                  {isError ? "Повторить сохранение" : "Сохранить заметку"}
                </Button>
                <button onClick={() => setNote(null)}>
                  Отменить правку заметки
                </button>
              </>
            )}
            <Button
              disabled={!ready || !!note || issueDirty}
              onClick={() => confirmApprove(true)}
            >
              Согласовать и опубликовать
            </Button>
          </>
        )}
        <Dialog
          open={approve && own}
          onOpenChange={(open) => {
            if (!isPending) confirmApprove(open);
          }}
        >
          <DialogContent>
            <DialogTitle>Подтвердите публикацию</DialogTitle>
            <DialogDescription>
              Вакансия станет доступна кандидатам. Работодатель получит
              уведомление.
            </DialogDescription>
            {context}
            {nextOption}
            <Button
              disabled={isPending || !ready || !!note || issueDirty}
              onClick={() => write.mutate({ path: "approve" })}
            >
              Опубликовать
            </Button>
            <Button
              variant="outline"
              disabled={isPending}
              onClick={() => confirmApprove(false)}
            >
              Отмена
            </Button>
            {error && <p role="alert">{error}</p>}
          </DialogContent>
        </Dialog>
        {(Object.keys(decisions) as Decision[])
          .filter((k) => actions.includes(k))
          .map((k) => (
            <Button
              variant={k === "RETURN_FOR_REVISION" ? "outline" : "destructive"}
              key={k}
              disabled={!!note || !rules.data || issueDirty}
              onClick={() => {
                setDecision(k);
                select([]);
              }}
            >
              {decisions[k][1]}
            </Button>
          ))}
        {decision && actions.includes(decision) && rules.data && (
          <>
            <Dialog
              open
              onOpenChange={(open) => {
                if (
                  !open &&
                  !isPending &&
                  (!comment.trim() ||
                    window.confirm("Отменить ввод комментария?"))
                ) {
                  setDecision(null);
                  setComment("");
                }
              }}
            >
              <DialogContent className="max-h-[90dvh] overflow-y-auto">
                <DialogTitle>{decisions[decision][1]}</DialogTitle>
                <DialogDescription>
                  {decision === "UNPUBLISH"
                    ? "Вакансия исчезнет из каталога, рекомендаций и поиска. Публичная ссылка и новые отклики станут недоступны. Отклики и переписка сохранятся. Для исправления потребуется отдельный возврат на доработку."
                    : decision === "REJECT"
                      ? "Вакансия будет отклонена."
                      : "Работодатель сможет внести изменения и повторно отправить вакансию."}{" "}
                  Работодатель получит комментарий.
                </DialogDescription>
                {context}
                <fieldset disabled={isPending} className="grid min-w-0 gap-3">
                  <b>Причины решения</b>
                  {Object.entries(rules.data.reasons[decision]).map(
                    ([code, label]) => (
                      <label key={code}>
                        <input
                          type="checkbox"
                          checked={selected.includes(code)}
                          disabled={
                            ["PUBLISHED", "UNPUBLISHED"].includes(v.status) &&
                            selected.length >= 3 &&
                            !selected.includes(code)
                          }
                          onChange={() =>
                            select(
                              selected.includes(code)
                                ? selected.filter((x) => x !== code)
                                : [...selected, code],
                            )
                          }
                        />{" "}
                        {label}
                      </label>
                    ),
                  )}
                  <select
                    className="w-full rounded-lg border p-2"
                    aria-label="Шаблон комментария"
                    value=""
                    onChange={(e) =>
                      setComment(
                        (comment + " " + e.target.value).trim().slice(0, 2000),
                      )
                    }
                  >
                    <option value="">Добавить шаблон</option>
                    {[
                      "Пожалуйста, уточните условия работы и размер оплаты.",
                      "Уберите внешние ссылки и контактные данные из описания.",
                      "Укажите конкретные обязанности и требования к кандидату.",
                      "Проверьте достоверность сведений о компании.",
                    ].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  <label>
                    Комментарий для работодателя
                    <Textarea
                      value={comment}
                      maxLength={2000}
                      onChange={(e) => setComment(e.target.value)}
                    />
                  </label>
                  <span>{comment.length} / 2000</span>
                  <div className="rounded-xl bg-sky-50 p-3 whitespace-pre-wrap wrap-anywhere">
                    <b>Сообщение работодателю</b>
                    <p>{comment.trim() || "Введите комментарий"}</p>
                    {decision !== "UNPUBLISH" &&
                      v.status !== "UNPUBLISHED" &&
                      r?.issues
                        .filter((issue) => issue.visibleToEmployer)
                        .map((issue) => (
                          <p key={issue.id} className="mt-2 border-t pt-2">
                            «{issue.quote}» · {issue.comment}
                          </p>
                        ))}
                  </div>
                  {v.status === "MODERATION" && nextOption}
                  {error && <p role="alert">{error}</p>}
                  <Button
                    disabled={
                      !selected.length ||
                      comment.trim().length < 3 ||
                      !!note ||
                      isPending
                    }
                    onClick={() =>
                      write.mutate({
                        path:
                          decision === "RETURN_FOR_REVISION" &&
                          v.status === "UNPUBLISHED"
                            ? "request-correction"
                            : decisions[decision][0],
                        fields: { comment: comment.trim(), reasons: selected },
                      })
                    }
                  >
                    Подтвердить решение
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      if (
                        !comment.trim() ||
                        window.confirm("Отменить ввод комментария?")
                      ) {
                        setDecision(null);
                        setComment("");
                      }
                    }}
                  >
                    Отмена
                  </Button>
                </fieldset>
              </DialogContent>
            </Dialog>
          </>
        )}
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </Card>
  );
}
