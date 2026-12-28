"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  useFavoriteVacancies,
  useFavoriteVacancyRemove,
  useVacancyHistory,
  useVacancyHistoryMutations,
} from "../hooks";

import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
type Row = {
  id: string;
  vacancy: {
    id: string;
    title: string;
    available?: boolean;
    employer?: { shortName: string | null; legalName: string };
  };
};
function PersonalList({ history = false }: { history?: boolean }) {
  const favorites = useFavoriteVacancies(!history);
  const views = useVacancyHistory(history);
  const query = history ? views : favorites;
  const favoriteRemove = useFavoriteVacancyRemove();
  const actions = useVacancyHistoryMutations();
  const remove = history ? actions.remove : favoriteRemove;
  const items: Row[] = query.data ?? [];
  return (
    <main className="mx-auto w-full max-w-[85rem] flex-1 space-y-6 px-4 py-8 sm:px-6">
      <Link className="text-primary" href="/vacancies">
        ← К вакансиям
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {history ? "История просмотров" : "Избранные вакансии"}
        </h1>
        {history && items.length > 0 && (
          <Button
            variant="outline"
            disabled={actions.clear.isPending}
            onClick={() => {
              if (window.confirm("Очистить историю просмотров?"))
                actions.clear.mutate(undefined, {
                  onError: () => toast.error("Не удалось очистить историю"),
                });
            }}
          >
            Очистить историю
          </Button>
        )}
      </header>
      {query.isPending ? (
        <Skeleton className="h-40" />
      ) : query.isError ? (
        <p role="alert">
          Не удалось загрузить список.{" "}
          <Button onClick={() => void query.refetch()}>Повторить</Button>
        </p>
      ) : !items.length ? (
        <Card className="p-8 text-center">Пока здесь нет вакансий.</Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map(({ id, vacancy: v }) => (
            <Card
              key={id}
              className="flex flex-row flex-wrap items-center justify-between gap-3 rounded-2xl border p-5 shadow-none"
            >
              <div className="min-w-0 flex-1 basis-48 wrap-anywhere">
                {v.available === false ? (
                  <p className="font-semibold text-muted-foreground">
                    Вакансия недоступна
                  </p>
                ) : (
                  <Link
                    href={"/vacancies/" + v.id}
                    className="text-lg font-bold hover:text-primary"
                  >
                    {v.title}
                  </Link>
                )}
                <p className="text-sm text-muted-foreground">
                  {v.employer?.shortName || v.employer?.legalName}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm("Удалить вакансию из списка?"))
                    remove.mutate(v.id, {
                      onError: () => toast.error("Не удалось удалить вакансию"),
                    });
                }}
              >
                Удалить
              </Button>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
export function FavoriteVacanciesPage() {
  return <PersonalList />;
}
export function VacancyHistoryPage() {
  return <PersonalList history />;
}
