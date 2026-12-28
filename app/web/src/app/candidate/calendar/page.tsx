"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { AuthGuard } from "@/features/auth/components/auth-guard";
import { authStore } from "@/features/auth/store";
import { ApplicationTabs } from "@/features/applications/components/application-tabs";
import { apiClient } from "@/lib/api/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

type Interview = {
  applicationId: string;
  vacancyTitle: string;
  vacancyAvailable: boolean;
  employer: string;
  scheduledAt: string;
  comment: string | null;
};
function CalendarContent() {
  const user = authStore((s) => s.user?.id);
  const query = useQuery({
    queryKey: ["candidate", user, "calendar", "interviews"],
    refetchOnWindowFocus: true,
    refetchInterval: 30000,
    queryFn: async () =>
      (await apiClient.get<Interview[]>("/candidate/calendar/interviews")).data,
  });
  return (
    <main className="mx-auto w-full max-w-[85rem] flex-1 px-4 py-8 sm:px-6">
      <ApplicationTabs active="calendar" />
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Собеседования
      </h1>
      <p className="mt-2 mb-6 text-muted-foreground">
        Здесь указана дата перехода на этап интервью. Время встречи уточните у
        работодателя.
      </p>
      {query.isPending ? (
        <Skeleton className="h-48" />
      ) : query.isError ? (
        <div role="alert">
          Не удалось загрузить собеседования.{" "}
          <Button onClick={() => void query.refetch()}>Повторить</Button>
        </div>
      ) : !query.data.length ? (
        <p className="rounded-2xl border bg-card p-8 text-center">
          Сейчас нет откликов на этапе интервью.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {query.data.map((i) => (
            <article
              key={i.applicationId}
              className="space-y-2 rounded-2xl border bg-card p-6 wrap-anywhere"
            >
              <time className="text-sm text-primary" dateTime={i.scheduledAt}>
                {new Date(i.scheduledAt).toLocaleDateString("ru-RU", {
                  dateStyle: "long",
                })}
              </time>
              <h2 className="text-xl font-bold">
                <Link
                  className="hover:text-primary"
                  href={"/candidate/applications/" + i.applicationId}
                >
                  {i.vacancyTitle}
                </Link>
              </h2>
              <p>{i.employer}</p>
              {i.vacancyAvailable===false&&<p className="text-sm text-muted-foreground">Вакансия больше не опубликована</p>}
              {i.comment && (
                <p className="rounded-lg bg-muted p-3 whitespace-pre-line">
                  {i.comment}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
export default function Calendar() {
  return (
    <AuthGuard requiredRole="CANDIDATE">
      <CalendarContent />
    </AuthGuard>
  );
}
