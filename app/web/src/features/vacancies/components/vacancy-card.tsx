import Link from "next/link";
import { FavoriteVacancyToggle } from "@/features/candidate/components/favorite-vacancy-toggle";
import { buttonVariants } from "@/components/ui/button";
import { authStore } from "@/features/auth/store";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type {
  PublicVacancy,
  VacancyListParams,
} from "@/features/vacancies/types";
import { serializeVacancySearchParams } from "@/features/vacancies/lib";
import {
  formatSalary,
  getEmploymentLabel,
  getRegionLabel,
  getWorkFormatLabel,
} from "@/features/vacancies/lib";

interface VacancyCardProps {
  vacancy: PublicVacancy;
  searchContext: VacancyListParams;
}

export function VacancyCard({ vacancy, searchContext }: VacancyCardProps) {
  const search = serializeVacancySearchParams(searchContext);
  const href = `/vacancies/${encodeURIComponent(vacancy.id)}${search ? `?${search}` : ""}`;
  const location = [
    vacancy.locationCity,
    getRegionLabel(vacancy.locationRegion),
  ]
    .filter(Boolean)
    .join(", ");
  const role = authStore((state) => state.user?.role);
  const company =
    vacancy.employer?.shortName ||
    vacancy.employer?.legalName ||
    "Работодатель";
  const logoColor = [
    "bg-violet-100 text-violet-800",
    "bg-sky-100 text-sky-800",
    "bg-emerald-100 text-emerald-800",
    "bg-orange-100 text-orange-800",
  ][company.charCodeAt(0) % 4];
  const tags = [
    location,
    getWorkFormatLabel(vacancy.workFormat),
    getEmploymentLabel(vacancy.employmentType),
    ...(vacancy.requirements
      ?.filter((item) => item.type === "EXPERIENCE")
      .map((item) => item.name) ?? []),
  ];
  const skills = vacancy.requirements
    ?.filter((item) => item.type === "SKILL")
    .slice(0, 3);
  return (
    <Card className="gap-3 rounded-2xl border p-4 shadow-none transition-colors hover:border-primary/60 focus-within:border-primary sm:p-5">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={`grid size-10 shrink-0 place-items-center rounded-xl font-bold ${logoColor}`}
        >
          {company[0]}
        </span>
        <div className="min-w-0 flex-1 wrap-anywhere">
          <h2 className="text-lg font-bold leading-tight sm:text-xl">
            <Link href={href} className="hover:text-primary">
              {vacancy.title}
            </Link>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{company}</p>
        </div>
        <FavoriteVacancyToggle vacancyId={vacancy.id} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <strong>
          {formatSalary(vacancy.salaryMin, vacancy.salaryMax, vacancy.currency)}
        </strong>
        {tags.filter(Boolean).map((tag) => (
          <span key={tag} className="rounded-md bg-muted px-2 py-1 text-xs">
            {tag}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {skills?.map((skill) => (
          <Badge key={skill.id} variant="outline">
            {skill.name}
          </Badge>
        ))}
        <Link
          href={
            role && role !== "CANDIDATE"
              ? href
              : `/vacancies/${encodeURIComponent(vacancy.id)}/apply${search ? `?${search}` : ""}`
          }
          className={buttonVariants({
            variant: "secondary",
            className: "ml-auto hover:bg-primary hover:text-primary-foreground",
          })}
        >
          {role && role !== "CANDIDATE" ? "Подробнее" : "Откликнуться"}
        </Link>
      </div>
    </Card>
  );
}
