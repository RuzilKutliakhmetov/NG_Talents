"use client";

import { useQuery } from "@tanstack/react-query";
import { authStore } from "@/features/auth/store";
import { useVacancyApplication } from "@/features/applications/hooks";
import { apiClient } from "@/lib/api/client";
import { Skeleton } from "@/components/ui/skeleton";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, CircleCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FavoriteVacancyToggle } from "@/features/candidate/components/favorite-vacancy-toggle";
import type { PublicVacancy } from "@/features/vacancies/types";
import {
  formatPublishedDate,
  formatSalary,
  getCertificationLabel,
  getEmploymentLabel,
  getRegionLabel,
  getRequirementLabel,
  getWorkFormatLabel,
} from "@/features/vacancies/lib";

interface VacancyDetailsProps {
  vacancy: PublicVacancy;
  backHref: string;
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="text-base leading-7 text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

export function VacancyDetails({ vacancy, backHref }: VacancyDetailsProps) {
  const employerName =
    vacancy.employer?.shortName?.trim() || vacancy.employer?.legalName?.trim();
  const location = [
    vacancy.locationCity,
    getRegionLabel(vacancy.locationRegion),
  ]
    .filter(Boolean)
    .join(", ");
  const publishedAt = formatPublishedDate(vacancy.publishedAt);
  const benefits = [
    vacancy.housingProvided ? "Предоставляется жильё" : undefined,
    vacancy.flightProvided ? "Оплачивается перелёт" : undefined,
    vacancy.travelProvided ? "Оплачивается проезд" : undefined,
    vacancy.medicalInsurance ? "Медицинская страховка" : undefined,
  ].filter((benefit): benefit is string => Boolean(benefit));

  const requirements = (vacancy.requirements ?? []).filter(
    (requirement) =>
      requirement.name?.trim() || requirement.description?.trim(),
  );
  const certifications = (vacancy.certifications ?? []).filter(
    (certification) =>
      certification.name?.trim() || getCertificationLabel(certification.type),
  );

  const user = authStore((state) => state.user);
  const candidate = user?.role === "CANDIDATE";
  const applied = useVacancyApplication(vacancy.id, candidate).data?.items[0];
  const company = useQuery({
    queryKey: ["public-employer", vacancy.employerId],
    queryFn: async () =>
      (
        await apiClient.get<{
          description: string | null;
          vacanciesCount: number;
        }>("/public/employers/" + vacancy.employerId)
      ).data,
    enabled: Boolean(vacancy.employerId),
    retry: false,
  });
  const match = useQuery({
    queryKey: ["candidate", user?.id, "recommendations", "match", vacancy.id],
    queryFn: async () =>
      (
        await apiClient.get<{
          score: number;
          reasons: string[];
          missing: string[];
        }>("/candidate/recommendations/" + vacancy.id + "/match")
      ).data,
    enabled: candidate,
    retry: false,
  });
  const closed = Boolean(
    vacancy.closedAt ||
    (vacancy.expiresAt && Date.parse(vacancy.expiresAt) <= Date.now()),
  );
  const tags = [
    getWorkFormatLabel(vacancy.workFormat),
    getEmploymentLabel(vacancy.employmentType),
    vacancy.schedule,
    location,
    vacancy.locationAddress,
  ];
  const skills = requirements.filter(
    (item) => item.type === "SKILL" && item.name,
  );
  return (
    <main className="mx-auto w-full max-w-[85rem] flex-1 px-4 py-7 sm:px-6">
      <Link
        href={backHref}
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:underline dark:text-blue-300"
      >
        <ArrowLeft aria-hidden className="size-4" /> К результатам поиска
      </Link>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20.5rem]">
        <div className="min-w-0 space-y-5 wrap-anywhere">
          <Card className="gap-5 rounded-2xl border p-5 shadow-none sm:p-7">
            {publishedAt && (
              <p className="text-sm text-muted-foreground">
                Опубликована {publishedAt}
              </p>
            )}
            <h1 className="text-3xl font-bold tracking-tight sm:text-[2.6875rem] sm:leading-tight">
              {vacancy.title}
            </h1>
            <p className="text-xl font-bold sm:text-2xl">
              {formatSalary(
                vacancy.salaryMin,
                vacancy.salaryMax,
                vacancy.currency,
              )}
              {(vacancy.salaryMin != null || vacancy.salaryMax != null) &&
                typeof vacancy.salaryGross === "boolean" &&
                (vacancy.salaryGross ? " до вычета налогов" : " на руки")}
            </p>
            <div className="flex flex-wrap gap-2">
              {Array.from(new Set(tags.filter(Boolean))).map((tag) => (
                <span
                  className="rounded-md bg-muted px-3 py-1 text-sm"
                  key={tag}
                >
                  {tag}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {applied ? (
                <Link
                  className={buttonVariants()}
                  href={"/candidate/applications/" + applied.id}
                >
                  Мой отклик
                </Link>
              ) : closed ? (
                <span role="status">Приём откликов завершён</span>
              ) : (
                (!user || candidate) && (
                  <Link
                    className={buttonVariants({ size: "lg" })}
                    href={
                      "/vacancies/" +
                      vacancy.id +
                      "/apply" +
                      backHref.slice("/vacancies".length)
                    }
                  >
                    Откликнуться
                  </Link>
                )
              )}
              <FavoriteVacancyToggle vacancyId={vacancy.id} />
            </div>
          </Card>
          <Card className="gap-6 rounded-2xl border p-5 shadow-none empty:hidden sm:p-7">
            {vacancy.description?.trim() ? (
              <DetailSection title="О вакансии">
                <p className="whitespace-pre-line text-foreground/85">
                  {vacancy.description}
                </p>
              </DetailSection>
            ) : null}

            {vacancy.responsibilities?.trim() ? (
              <DetailSection title="Чем предстоит заниматься">
                <p className="whitespace-pre-line text-foreground/85">
                  {vacancy.responsibilities}
                </p>
              </DetailSection>
            ) : null}

            {vacancy.requirementsText?.trim() || requirements.length ? (
              <DetailSection title="Что для нас важно">
                {vacancy.requirementsText?.trim() ? (
                  <p className="mb-4 whitespace-pre-line text-foreground/85">
                    {vacancy.requirementsText}
                  </p>
                ) : null}
                {requirements.length ? (
                  <ul className="space-y-3">
                    {requirements.map((requirement) => (
                      <li key={requirement.id} className="border-l-2 pl-4">
                        <p className="font-medium text-foreground">
                          {requirement.name}
                          {requirement.required ? (
                            <span className="ml-2 text-xs text-muted-foreground">
                              обязательно
                            </span>
                          ) : null}
                        </p>
                        {requirement.type &&
                        getRequirementLabel(requirement.type) ? (
                          <p className="text-xs">
                            {getRequirementLabel(requirement.type)}
                          </p>
                        ) : null}
                        {requirement.description?.trim() ? (
                          <p>{requirement.description}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </DetailSection>
            ) : null}

            {certifications.length ? (
              <DetailSection title="Сертификаты">
                <ul className="space-y-2">
                  {certifications.map((certification) => (
                    <li
                      key={certification.id}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <span className="text-foreground">
                        {certification.name?.trim() ||
                          getCertificationLabel(certification.type)}
                      </span>
                      <Badge variant="outline">
                        {certification.required
                          ? "Обязательный"
                          : "Необязательный"}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </DetailSection>
            ) : null}

            {vacancy.conditions?.trim() ? (
              <DetailSection title="Что мы предлагаем">
                <p className="whitespace-pre-line text-foreground/85">
                  {vacancy.conditions}
                </p>
              </DetailSection>
            ) : null}

            {benefits.length ? (
              <DetailSection title="Преимущества">
                <ul className="grid gap-2 sm:grid-cols-2">
                  {benefits.map((benefit) => (
                    <li key={benefit} className="text-foreground/85">
                      {benefit}
                    </li>
                  ))}
                </ul>
              </DetailSection>
            ) : null}

            {skills.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <Badge key={skill.id} variant="outline">
                    {skill.name}
                  </Badge>
                ))}
              </div>
            )}
          </Card>
        </div>
        <aside className="grid min-w-0 gap-5 wrap-anywhere">
          <Card className="gap-4 rounded-2xl border p-6 shadow-none">
            <div className="flex items-center gap-3">
              <span
                aria-hidden
                className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-xl font-bold text-primary"
              >
                {employerName?.[0] || "—"}
              </span>
              <h2 className="font-bold">{employerName || "Работодатель"}</h2>
            </div>
            {company.data?.description && (
              <p className="line-clamp-5 text-sm leading-6 text-muted-foreground">
                {company.data.description}
              </p>
            )}
            {company.data && (
              <Link
                className="text-sm font-semibold text-blue-700 hover:underline dark:text-blue-300"
                href={"/employers/" + vacancy.employerId}
              >
                О компании · Вакансии ({company.data.vacanciesCount}) →
              </Link>
            )}
          </Card>
          {candidate && match.isLoading && (
            <Skeleton className="h-32 rounded-2xl" />
          )}
          {candidate && match.data && (
            <section className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-950">
              <h2 className="flex items-center gap-2 text-lg font-bold text-success">
                <CircleCheck aria-hidden className="size-5" />
                {match.data.score}% совпадения
              </h2>
              {match.data.reasons.length > 0 && (
                <p>{match.data.reasons.join(" · ")}</p>
              )}
              {match.data.missing.length > 0 && (
                <p>Стоит уточнить — {match.data.missing.join(", ")}</p>
              )}
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
