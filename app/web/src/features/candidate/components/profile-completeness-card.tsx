"use client";

import { Card } from "@/components/ui/card";

import { useProfileCompleteness } from "../hooks";
export function ProfileCompletenessCard({ resumeId }: { resumeId?: string }) {
  const query = useProfileCompleteness(resumeId);
  if (query.isPending)
    return <Card className="mb-5 p-5">Проверяем профиль…</Card>;
  if (query.isError || !query.data)
    return (
      <button type="button" onClick={() => void query.refetch()}>
        Повторить проверку профиля
      </button>
    );
  const data = query.data;
  return (
    <Card className="mb-5 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Заполненность профиля</h2>
          <p className="text-sm text-muted-foreground">
            {data.completedSections} из {data.totalSections} разделов
          </p>
        </div>
        <strong className="text-2xl">{data.percentage}%</strong>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${data.percentage}%` }}
        />
      </div>
      {data.suggestions.length ? (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-medium">Что можно добавить</p>
          {data.suggestions
            .slice(0, 3)
            .map((item: { key: string; title: string; weight: number }) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span>{item.title}</span>
              </div>
            ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-green-700">
          Профиль заполнен полностью.
        </p>
      )}
    </Card>
  );
}
