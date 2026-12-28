"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { apiClient } from "@/lib/api/client";
import { formatSalary } from "@/features/vacancies/lib";
import { FavoriteVacancyToggle } from "./favorite-vacancy-toggle";

interface Results {
  resumes: { id: string; title: string; isPrimary: boolean }[];
  resumeId: string | null;
  items: {
    id: string;
    title: string;
    employer: string;
    city: string | null;
    salaryMin: number | null;
    salaryMax: number | null;
    currency: string;
    score: number;
    reasons: string[];
    missing: string[];
  }[];
}
const path = "/candidate/recommendations";
export function Recommendations({ userId }: { userId: string }) {
  const [resumeId, select] = useState("");
  const [hidden, toggle] = useState(false);
  const client = useQueryClient();
  const key = ["candidate", userId, "recommendations"];
  const query = useQuery({
    queryKey: [...key, resumeId, hidden],
    queryFn: async () =>
      (
        await apiClient.get<Results>(path, {
          params: { resumeId: resumeId || undefined, hidden },
        })
      ).data,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus:true,
    refetchInterval:30000,
    retry: false,
  });
  const change = useMutation({
    mutationFn: (id: string) =>
      hidden
        ? apiClient.delete(path + "/" + id + "/hide")
        : apiClient.post(path + "/" + id + "/hide"),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  const data = query.data;
  if (query.isError)
    return (
      <Button
        onClick={() => {
          select("");
          void query.refetch();
        }}
      >
        Не удалось загрузить рекомендации. Повторить
      </Button>
    );
  if (!data) return <p role="status">Подбираем вакансии…</p>;
  if (!data.resumeId)
    return (
      <div>
        Для подбора заполните структурированное резюме.{" "}
        <Link className="underline" href="/candidate/resumes/new">
          Создать резюме
        </Link>
      </div>
    );
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label>
          Резюме{" "}
          <select
            className="max-w-full rounded-lg border bg-background p-2"
            value={data.resumeId}
            onChange={(e) => select(e.target.value)}
          >
            {data.resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
                {r.isPrimary ? " · основное" : ""}
              </option>
            ))}
          </select>
        </label>
        <Button variant="outline" onClick={() => toggle(!hidden)}>
          {hidden ? "К рекомендациям" : "Скрытые вакансии"}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Баллы отражают подтверждённые совпадения из 100 возможных. Сначала
        показаны вакансии с меньшим числом неподтверждённых обязательных
        требований.
      </p>
      {change.isError && (
        <p role="alert">Не удалось изменить список. Попробуйте ещё раз.</p>
      )}
      {!data.items.length && (
        <p>
          {hidden
            ? "Скрытых вакансий нет."
            : "Совпадений пока нет. Уточните должность и навыки в резюме."}
        </p>
      )}
      {data.items.map((v) => (
        <article
          key={v.id}
          className="space-y-3 rounded-2xl border bg-card p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <Link
                className="text-xl font-semibold hover:underline"
                href={"/vacancies/" + v.id}
              >
                {v.title}
              </Link>
              <p>{[v.employer, v.city].filter(Boolean).join(" · ")}</p>
            </div>
            <FavoriteVacancyToggle vacancyId={v.id} />
          </div>
          <p className="font-semibold">
            {formatSalary(v.salaryMin, v.salaryMax, v.currency)}
          </p>
          <p className="text-sm">
            <strong>{v.score} / 100</strong> ·{" "}
            {v.reasons.join(" · ") || "Нет совпадений"}
          </p>
          {!!v.missing.length && (
            <p className="text-sm text-muted-foreground">
              Проверьте обязательные требования — {v.missing.join(", ")}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Link
              className={buttonVariants({ size: "sm" })}
              href={"/vacancies/" + v.id + "#apply"}
            >
              Откликнуться
            </Link>
            <Button
              variant="ghost"
              size="sm"
              disabled={change.isPending}
              onClick={() => change.mutate(v.id)}
            >
              {hidden ? "Вернуть" : "Скрыть"}
            </Button>
          </div>
        </article>
      ))}
    </section>
  );
}
