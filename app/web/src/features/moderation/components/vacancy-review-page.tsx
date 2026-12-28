"use client";
import {SelectedRound} from "./selected-round";


import { toast } from "sonner";
import { Copy } from "lucide-react";
import { ReviewText, PositionBar } from "./review-content";
import { useState, type ReactNode } from "react";
import { useListState } from "../queue-state";
import { useRouter } from "next/navigation";
import { ReviewPanel } from "./review-panel";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatSalary,
  getCertificationLabel,
  getEmploymentLabel,
  getRegionLabel,
  getRequirementLabel,
  getWorkFormatLabel,
} from "@/features/vacancies/lib";
import { formatApiError } from "@/features/employer/lib";

import { useModerationVacancy, useVacancyModerationAudit } from "../hooks";
import type { ModerationAuditEntry } from "../types";

const STATUS_LABELS = {
  UNPUBLISHED: "Снята с публикации",
  DRAFT: "Черновик",
  PENDING_MODERATION: "Ожидает модерации",
  MODERATION: "На модерации",
  PUBLISHED: "Опубликована",
  PAUSED: "Приостановлена",
  CLOSED: "Закрыта",
  REJECTED: "Отклонена",
  ARCHIVED: "В архиве",
} as const;

const AUDIT_ACTION_LABELS: Record<ModerationAuditEntry["action"], string> = {
  SUBMIT: "Первая отправка",
  RETURN_FOR_REVISION: "Возврат на доработку",
  UNPUBLISH: "Снятие с публикации",
  RELEASE: "Освобождение проверки",
  REASSIGN: "Переназначение",
  START_MODERATION: "Начало проверки",
  APPROVE: "Одобрение",
  REJECT: "Отклонение",
  RESUBMIT: "Повторная отправка",
};

function formatDateTime(value: string | null | undefined) {
  if (!value) return "Не указана";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Не указана";
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function VacancyReviewPage({ vacancyId }: { vacancyId: string }) {
  const router = useRouter();
  const list = useListState();
  const [issueDraft, setIssueDraft] = useState("");
  const vacancyQuery = useModerationVacancy(vacancyId);
  const auditQuery = useVacancyModerationAudit(vacancyId, Boolean(vacancyId));
  return (
    <main className="mx-auto w-full max-w-[96rem] wrap-anywhere flex-1 px-4 py-8 sm:px-6">
      <SelectedRound id={vacancyId}/><div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Проверка вакансии
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ID вакансии: <span className="font-mono">{vacancyId}</span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Копировать ID"
              onClick={() =>
                navigator.clipboard.writeText(vacancyId).then(
                  () => toast.success("ID скопирован"),
                  () => toast.error("Не удалось скопировать ID"),
                )
              }
            >
              <Copy />
            </Button>
          </p>
        </div>
        <Button
          variant="outline"
          data-leave-review
          onClick={() =>
            router.push(
              list.linked
                ? list.href({ focus: vacancyId })
                : "/moderator/inbox",
            )
          }
        >
          К списку вакансий
        </Button>
      </div>

      {vacancyQuery.isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-[460px] rounded-2xl" />
        </div>
      ) : vacancyQuery.isError && !vacancyQuery.data ? (
        <Card className="rounded-2xl border p-6 shadow-none" role="alert">
          <h2 className="text-lg font-semibold">
            Не удалось загрузить вакансию
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {formatApiError(vacancyQuery.error)}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => void vacancyQuery.refetch()}
          >
            Повторить
          </Button>
        </Card>
      ) : (
        <>
          {vacancyQuery.isError && (
            <p role="alert">
              Данные могли устареть.{" "}
              <Button onClick={() => vacancyQuery.refetch()}>Обновить</Button>
            </p>
          )}
          <PositionBar v={vacancyQuery.data}>
            <Badge>{STATUS_LABELS[vacancyQuery.data.status]}</Badge>
          </PositionBar>
          <Card className="mb-5 flex flex-wrap items-start justify-between gap-4 p-6">
            <div>
              <h2 className="text-xl font-semibold">
                {vacancyQuery.data.title}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {vacancyQuery.data.employer.shortName ||
                  vacancyQuery.data.employer.legalName}
              </p>
            </div>
          </Card>

          {vacancyQuery.data.moderationComment ? (
            <Card className="mb-5 border-destructive/40 p-5">
              <h2 className="font-semibold">Комментарий модерации</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm">
                {vacancyQuery.data.moderationComment}
              </p>
            </Card>
          ) : null}

          <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)]">
            <div className="space-y-5">
              <ReviewText
                onDraft={setIssueDraft}
                key={vacancyId + vacancyQuery.data.round?.id}
                v={vacancyQuery.data}
              />

              <Section title="Условия работы">
                <InfoItem
                  label="Зарплата"
                  value={formatSalary(
                    vacancyQuery.data.salaryMin,
                    vacancyQuery.data.salaryMax,
                    vacancyQuery.data.currency,
                  )}
                />
                <InfoItem
                  label="Зарплата до/после налогов"
                  value={
                    vacancyQuery.data.salaryGross === null
                      ? "Не указано"
                      : vacancyQuery.data.salaryGross
                        ? "До удержания налогов"
                        : "После удержания налогов"
                  }
                />
                <InfoItem
                  label="Занятость"
                  value={
                    getEmploymentLabel(vacancyQuery.data.employmentType) ??
                    vacancyQuery.data.employmentType
                  }
                />
                <InfoItem
                  label="Формат работы"
                  value={
                    getWorkFormatLabel(vacancyQuery.data.workFormat) ??
                    vacancyQuery.data.workFormat
                  }
                />
                <InfoItem
                  label="Регион"
                  value={
                    getRegionLabel(vacancyQuery.data.locationRegion) ??
                    vacancyQuery.data.locationRegion
                  }
                />
                <InfoItem
                  label="Город"
                  value={vacancyQuery.data.locationCity}
                />

                <InfoItem
                  label="Жильё"
                  value={
                    vacancyQuery.data.housingProvided
                      ? "Предоставляется"
                      : "Не предоставляется"
                  }
                />
                <InfoItem
                  label="Проезд / перелёт"
                  value={
                    vacancyQuery.data.travelProvided
                      ? "Оплачивается"
                      : "Не оплачивается"
                  }
                />
                <InfoItem
                  label="Медицинская страховка"
                  value={
                    vacancyQuery.data.medicalInsurance
                      ? "Предоставляется"
                      : "Не предоставляется"
                  }
                />
              </Section>

              <Section title="Требования и сертификаты">
                {vacancyQuery.data.requirements.length ? (
                  <ul className="space-y-3">
                    {vacancyQuery.data.requirements.map((requirement) => (
                      <li
                        key={requirement.id}
                        className="rounded-md border p-3"
                      >
                        <p className="font-medium">
                          {requirement.name}{" "}
                          <span className="font-normal text-muted-foreground">
                            (
                            {getRequirementLabel(requirement.type) ??
                              requirement.type}
                            )
                          </span>
                        </p>
                        {requirement.description ? (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {requirement.description}
                          </p>
                        ) : null}
                        <p className="mt-1 text-xs text-muted-foreground">
                          {requirement.required
                            ? "Обязательное"
                            : "Необязательное"}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Структурированные требования не указаны.
                  </p>
                )}
                <div className="mt-4 space-y-3">
                  {vacancyQuery.data.certifications.length ? (
                    vacancyQuery.data.certifications.map((certification) => (
                      <div
                        key={certification.id}
                        className="rounded-md border p-3 text-sm"
                      >
                        <p className="font-medium">
                          {certification.name ||
                            getCertificationLabel(certification.type) ||
                            certification.type}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {certification.required
                            ? "Обязательный сертификат"
                            : "Необязательный сертификат"}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Сертификаты не указаны.
                    </p>
                  )}
                </div>
              </Section>

              <Section title="Компания и работодатель">
                <InfoItem
                  label="Юридическое наименование"
                  value={vacancyQuery.data.employer.legalName}
                />
                <InfoItem
                  label="Краткое наименование"
                  value={vacancyQuery.data.employer.shortName}
                />
                <InfoItem
                  label="ID компании"
                  value={vacancyQuery.data.employer.id}
                />
                <InfoItem
                  label="Создатель"
                  value={
                    vacancyQuery.data.createdBy
                      ? `${vacancyQuery.data.createdBy.firstName} ${vacancyQuery.data.createdBy.lastName}`.trim()
                      : undefined
                  }
                />
                <InfoItem
                  label="Email создателя"
                  value={vacancyQuery.data.createdBy?.email}
                />
                <InfoItem
                  label="ID создателя"
                  value={vacancyQuery.data.createdBy?.id}
                />
              </Section>

              <Section title="Даты">
                <InfoItem
                  label="Создана"
                  value={formatDateTime(vacancyQuery.data.createdAt)}
                />
                <InfoItem
                  label="Обновлена"
                  value={formatDateTime(vacancyQuery.data.updatedAt)}
                />
                <InfoItem
                  label="Опубликована"
                  value={formatDateTime(vacancyQuery.data.publishedAt)}
                />
                {vacancyQuery.data.status === "UNPUBLISHED" && (
                  <InfoItem
                    label="Снята с публикации"
                    value={formatDateTime(
                      vacancyQuery.data.lastDecision?.createdAt,
                    )}
                  />
                )}
                <InfoItem
                  label="Срок действия"
                  value={formatDateTime(vacancyQuery.data.expiresAt)}
                />
                <InfoItem
                  label="Закрыта"
                  value={formatDateTime(vacancyQuery.data.closedAt)}
                />
              </Section>

              <Section title="История модерации">
                {auditQuery.isPending ? (
                  <Skeleton className="h-24 rounded-xl" />
                ) : auditQuery.isError ? (
                  <div role="alert">
                    <p className="text-sm text-destructive">
                      {formatApiError(auditQuery.error)}
                    </p>
                    <Button
                      className="mt-3"
                      variant="outline"
                      size="sm"
                      onClick={() => void auditQuery.refetch()}
                    >
                      Повторить
                    </Button>
                  </div>
                ) : auditQuery.data.items.length ? (
                  <ol className="space-y-3">
                    {auditQuery.data.items.map((entry) => (
                      <li key={entry.id} className="rounded-md border p-3">
                        <p className="font-medium">
                          {AUDIT_ACTION_LABELS[entry.action]}
                          {entry.fromStatus && entry.toStatus
                            ? `: ${STATUS_LABELS[entry.fromStatus]} → ${STATUS_LABELS[entry.toStatus]}`
                            : ""}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {entry.actor.role} · {formatDateTime(entry.createdAt)}
                        </p>
                        {entry.comment ? (
                          <p className="mt-2 whitespace-pre-wrap text-sm">
                            {entry.comment}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Записей аудита пока нет.
                  </p>
                )}
              </Section>
            </div>

            <aside className="min-w-0 space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-auto">
              <Card className="gap-2 p-4 text-sm">
                <b>{vacancyQuery.data.employer.legalName}</b>
                <p>
                  ИНН {vacancyQuery.data.employer.inn} ·{" "}
                  {vacancyQuery.data.employer.verifiedAt
                    ? "Подтверждена"
                    : "Нет подтверждения"}
                </p>
                <p>
                  Активных вакансий {vacancyQuery.data.employer.active} ·
                  Отклонено ранее{" "}
                  {vacancyQuery.data.employer.previouslyRejected}
                </p>
              </Card>
              <Card className="gap-2 p-4 text-sm">
                <b>Предупреждения и замечания</b>
                <p className="text-muted-foreground">
                  Автоматические предупреждения недоступны.
                </p>
                {vacancyQuery.data.round?.issues.map((issue) => (
                  <button
                    key={issue.id}
                    className="rounded-lg bg-amber-50 p-3 text-left hover:bg-amber-100"
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent("review-highlight", { detail: issue }),
                      )
                    }
                  >
                    <b className="block">
                      {issue.visibleToEmployer
                        ? "Для работодателя"
                        : "Внутреннее"}
                    </b>
                    «{issue.quote}» · {issue.comment}
                  </button>
                ))}
              </Card>
              <ReviewPanel
                issueDirty={
                  issueDraft === vacancyId + vacancyQuery.data.round?.id
                }
                key={vacancyId + vacancyQuery.data.round?.id}
                vacancy={vacancyQuery.data}
              />
            </aside>
          </div>
        </>
      )}
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </Card>
  );
}

function InfoItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words text-sm">
        {value ?? "Не указано"}
      </dd>
    </div>
  );
}
