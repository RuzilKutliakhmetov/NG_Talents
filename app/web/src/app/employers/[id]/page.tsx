"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CandidateNavigation } from "@/features/applications/components/candidate-navigation";
import {
  formatSalary,
  getEmploymentLabel,
  getWorkFormatLabel,
} from "@/features/vacancies/lib";
type Company = {
  shortName: string | null;
  legalName: string;
  description: string | null;
  website: string | null;
  vacancies: {
    id: string;
    title: string;
    city: string | null;
    employmentType: string;
    workFormat: string;
    salaryMin: number | null;
    salaryMax: number | null;
    salaryCurrency: string;
  }[];
};
export default function PublicEmployerPage() {
  const { id } = useParams<{ id: string }>();
  const query = useQuery({
    queryKey: ["public-employer", id],
    queryFn: async () =>
      (
        await apiClient.get<Company>(
          "/public/employers/" + encodeURIComponent(id),
        )
      ).data,
    retry: false,
  });
  const company = query.data;
  const name = company?.shortName || company?.legalName;
  return (
    <div data-workspace="candidate" className="min-h-dvh bg-canvas">
      <CandidateNavigation />
      <main className="mx-auto max-w-[85rem] space-y-6 px-4 py-8 sm:px-6">
        <Link
          className="text-sm text-primary hover:underline"
          href="/vacancies"
        >
          ← Каталог вакансий
        </Link>
        {query.isPending ? (
          <Skeleton className="h-64" />
        ) : !company ? (
          <div role="alert" className="rounded-2xl border bg-card p-6">
            Страница компании недоступна.{" "}
            <Button variant="outline" onClick={() => void query.refetch()}>
              Повторить
            </Button>
          </div>
        ) : (
          <>
            <header className="rounded-3xl bg-linear-to-br from-[#092c24] to-[#095e43] p-6 text-white sm:p-10">
              <p className="text-sm text-emerald-100">Работодатель</p>
              <h1 className="my-3 text-3xl font-bold tracking-tight wrap-anywhere sm:text-4xl">
                {name}
              </h1>
              <a href="#jobs" className="underline underline-offset-4">
                Открытых вакансий — {company.vacancies.length}
              </a>
            </header>
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
              <section id="jobs" className="space-y-4">
                <h2 className="text-2xl font-bold">Вакансии компании</h2>
                {!company.vacancies.length && (
                  <p>Открытых вакансий пока нет.</p>
                )}
                {company.vacancies.map((v) => (
                  <Link
                    className="grid gap-2 rounded-2xl border bg-card p-5 wrap-anywhere hover:border-primary"
                    key={v.id}
                    href={"/vacancies/" + v.id}
                  >
                    <strong className="text-xl">{v.title}</strong>
                    <span>
                      {formatSalary(v.salaryMin, v.salaryMax, v.salaryCurrency)}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {[
                        v.city,
                        getEmploymentLabel(v.employmentType),
                        getWorkFormatLabel(v.workFormat),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </Link>
                ))}
              </section>
              <aside className="space-y-3 rounded-2xl border bg-card p-6 wrap-anywhere">
                <h2 className="text-xl font-bold">О компании</h2>
                <p className="whitespace-pre-line">
                  {company.description || "Компания пока не добавила описание."}
                </p>
                {company.website && /^https?:\/\//i.test(company.website) && (
                  <a
                    className="text-primary underline"
                    href={company.website}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Сайт компании ↗
                  </a>
                )}
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
