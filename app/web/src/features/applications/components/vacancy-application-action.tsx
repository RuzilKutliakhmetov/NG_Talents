"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";

import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { authStore } from "@/features/auth/store";
import { APPLICATION_STATUS_LABELS } from "@/features/applications/types";
import {
  useCandidateResumes,
  useCreateApplication,
  useVacancyApplication,
} from "@/features/applications/hooks";
import { normalizeApiError } from "@/lib/api/api-error";
import type { Application } from "@/types/api";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AuthGuard } from "@/features/auth/components/auth-guard";
import { usePublicVacancy } from "@/features/vacancies/hooks";
import {
  formatSalary,
  formatPublishedDate,
  getWorkFormatLabel,
  getEmploymentLabel,
} from "@/features/vacancies/lib";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, FileText } from "lucide-react";

export function VacancyApplicationAction() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams().toString();
  const suffix = search ? "?" + search : "";
  const path = "/vacancies/" + encodeURIComponent(id);
  const userId = authStore((state) => state.user?.id);
  return (
    <AuthGuard
      requiredRole="CANDIDATE"
      redirectTo={
        "/login?returnTo=" + encodeURIComponent(path + "/apply" + suffix)
      }
    >
      <main className="mx-auto w-full max-w-[85rem] px-4 py-8 sm:px-6">
        <Link
          href={path + suffix}
          className="inline-flex items-center gap-2 text-sm text-blue-700 hover:underline dark:text-blue-300"
        >
          <ArrowLeft className="size-4" aria-hidden />К вакансии
        </Link>
        <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-[2.5rem] sm:leading-tight">
          Отклик на вакансию
        </h1>
        <CandidateApplicationForm
          key={userId + ":" + id}
          vacancyId={id}
          back={path + suffix}
        />
      </main>
    </AuthGuard>
  );
}

function CandidateApplicationForm({
  vacancyId,
  back,
}: {
  vacancyId: string;
  back: string;
}) {
  const [now] = useState(() => Date.now());
  const router = useRouter();
  const vacancyQuery = usePublicVacancy(vacancyId);
  const existingQuery = useVacancyApplication(vacancyId, true);
  const resumesQuery = useCandidateResumes(true);
  const createMutation = useCreateApplication();
  const submitting = useRef(false);
  const [duplicate, setDuplicate] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [candidateComment, setCandidateComment] = useState("");
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdStatus, setCreatedStatus] = useState<
    Application["status"] | null
  >(null);

  const existing = existingQuery.data?.items[0];
  const appliedStatus = existing?.status ?? createdStatus;

  if (appliedStatus || duplicate) {
    return (
      <Card className="mt-6 p-5">
        <h2 className="font-semibold">Вы уже откликнулись</h2>
        {appliedStatus && (
          <p className="mt-1 text-sm text-muted-foreground">
            Текущий статус:{" "}
            {APPLICATION_STATUS_LABELS[appliedStatus] ?? appliedStatus}.
          </p>
        )}
        <Link
          href={
            existing
              ? "/candidate/applications/" + existing.id
              : "/candidate/applications"
          }
          className={buttonVariants({ variant: "outline" })}
        >
          Перейти к моим откликам
        </Link>
      </Card>
    );
  }

  if (
    existingQuery.isPending ||
    vacancyQuery.isPending ||
    resumesQuery.isPending
  )
    return <Skeleton className="mt-6 h-96 rounded-2xl" />;
  const vacancy = vacancyQuery.data;
  if (
    !vacancy ||
    existingQuery.isError ||
    resumesQuery.isError ||
    vacancyQuery.isError
  ) {
    return (
      <Card role="alert" className="mt-6 p-6">
        {vacancyQuery.isError
          ? "Вакансия недоступна или снята с публикации."
          : "Не удалось загрузить данные отклика."}
        <Button
          variant="outline"
          onClick={() =>
            void Promise.all([
              vacancyQuery.refetch(),
              existingQuery.refetch(),
              resumesQuery.refetch(),
            ])
          }
        >
          Повторить
        </Button>
      </Card>
    );
  }
  if (
    vacancy.closedAt ||
    (vacancy.expiresAt && Date.parse(vacancy.expiresAt) <= now)
  )
    return (
      <p role="status" className="mt-6">
        Приём откликов завершён.
      </p>
    );

  const published = resumesQuery.data.filter((r) => r.status === "PUBLISHED");
  const selected =
    resumeId === null
      ? (published.find((r) => r.isPrimary) ?? published[0])
      : published.find((r) => r.id === resumeId);
  const unavailable = Boolean(resumeId && !selected);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (unavailable || submitting.current || createMutation.isPending) return;
    if (coverLetter.length > 2000 || candidateComment.length > 1000) {
      setSubmitError("Проверьте допустимую длину введённых полей.");
      return;
    }

    submitting.current = true;
    setSubmitError(null);
    try {
      const result = await createMutation.mutateAsync({
        vacancyId,
        ...(selected ? { resumeId: selected.id } : {}),
        ...(coverLetter.trim() ? { coverLetter: coverLetter.trim() } : {}),
        ...(candidateComment.trim()
          ? { candidateComment: candidateComment.trim() }
          : {}),
      });
      setCreatedStatus(result.status);
      router.replace("/candidate/applications/" + result.id);
      toast.success(
        `Отклик отправлен. Статус: ${APPLICATION_STATUS_LABELS[result.status]}.`,
      );
    } catch (error) {
      const apiError = normalizeApiError(error);
      if (apiError.code === "APPLICATION_ALREADY_EXISTS") {
        setDuplicate(true);
        return;
      }
      submitting.current = false;
      setSubmitError(apiError.message);
    }
  };

  return (
    <>
      <p className="mt-2 mb-6 text-muted-foreground">
        Проверьте, какое резюме увидит работодатель, и добавьте письмо по
        желанию.
      </p>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20.5rem]">
        <Card className="min-w-0 rounded-2xl border p-5 shadow-none sm:p-7">
          <form onSubmit={submit}>
            <fieldset
              disabled={createMutation.isPending}
              className="grid min-w-0 gap-5"
            >
              <label htmlFor="resume" className="text-xl font-bold">
                1. Резюме
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-secondary p-4 text-secondary-foreground">
                <FileText aria-hidden className="size-5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <select
                    id="resume"
                    className="w-full truncate bg-secondary font-semibold"
                    value={selected?.id ?? ""}
                    onChange={(e) => setResumeId(e.target.value)}
                  >
                    {published.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.desiredPosition || r.title}
                        {r.isPrimary ? " · основное" : ""}
                      </option>
                    ))}
                    <option value="">Не прикреплять резюме</option>
                  </select>
                  {selected && (
                    <p className="mt-1 text-xs">
                      Обновлено {formatPublishedDate(selected.updatedAt)} ·
                      Готово к отправке
                    </p>
                  )}
                </div>
              </div>
              {unavailable && (
                <p role="alert">
                  Выбранное резюме больше недоступно.{" "}
                  <Button
                    type="button"
                    variant="link"
                    onClick={() => setResumeId(null)}
                  >
                    Обновить выбор
                  </Button>
                </p>
              )}
              {!published.length && (
                <p>
                  Нет опубликованных резюме. Можно отправить отклик без резюме
                  или опубликовать его в новой вкладке.
                </p>
              )}
              <Link
                href={
                  resumesQuery.data.length
                    ? "/candidate/resumes"
                    : "/candidate/resumes/new"
                }
                target="_blank"
                rel="noopener"
                className="w-fit text-sm font-medium text-blue-700 hover:underline dark:text-blue-300"
              >
                {resumesQuery.data.length
                  ? "Управление резюме"
                  : "Создать резюме"}{" "}
                ↗
              </Link>
              <div className="border-t pt-5">
                <label htmlFor="letter" className="text-xl font-bold">
                  2. Сопроводительное письмо
                </label>
                <p className="my-2 text-sm text-muted-foreground">
                  Необязательно. Расскажите, чем ваш опыт подходит для этой
                  работы.
                </p>
                <Textarea
                  id="letter"
                  className="min-h-36"
                  maxLength={2000}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Здравствуйте! Меня заинтересовала ваша вакансия…"
                />
                <p className="mt-1 text-right text-xs text-muted-foreground">
                  {coverLetter.length} / 2000
                </p>
              </div>
              <details>
                <summary className="cursor-pointer text-sm font-medium">
                  Дополнительная информация
                </summary>
                <Textarea
                  className="mt-2"
                  aria-label="Комментарий"
                  value={candidateComment}
                  maxLength={1000}
                  onChange={(e) => setCandidateComment(e.target.value)}
                />
                <p className="text-right text-xs">
                  {candidateComment.length} / 1000
                </p>
              </details>
              {submitError && (
                <p role="alert" className="text-destructive">
                  {submitError}
                </p>
              )}
              <div className="flex flex-wrap gap-3">
                <Button
                  type="submit"
                  disabled={unavailable || createMutation.isPending}
                >
                  {createMutation.isPending
                    ? "Отправляем…"
                    : "Отправить отклик"}
                </Button>
                {!createMutation.isPending && (
                  <Link
                    href={back}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    Отмена
                  </Link>
                )}
              </div>
            </fieldset>
          </form>
        </Card>
        <Card className="order-first gap-4 rounded-2xl border p-6 wrap-anywhere shadow-none lg:order-last">
          <p className="text-sm text-muted-foreground">
            {vacancy.employer.shortName || vacancy.employer.legalName}
          </p>
          <h2 className="text-xl font-bold">{vacancy.title}</h2>
          <strong>
            {formatSalary(
              vacancy.salaryMin,
              vacancy.salaryMax,
              vacancy.currency,
            )}
          </strong>
          <p className="text-sm">
            {[
              vacancy.locationCity,
              getWorkFormatLabel(vacancy.workFormat),
              getEmploymentLabel(vacancy.employmentType),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="rounded-xl bg-muted p-4 text-sm">
            <strong>Что дальше</strong>
            <p className="mt-1">
              Статус заявки и ответ работодателя появятся в разделе «Отклики».
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
