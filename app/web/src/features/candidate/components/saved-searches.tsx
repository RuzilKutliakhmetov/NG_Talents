"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { authStore } from "@/features/auth/store";
import { useSavedSearchMutations, useSavedSearches } from "../hooks";
import type { VacancyListParams } from "@/features/vacancies/types";

type SavedSearchItem = {
  id: string;
  name?: string;
  enabled: boolean;
  frequency: "IMMEDIATE" | "DAILY" | "WEEKLY";
  filters: Partial<VacancyListParams>;
};

export function SavedSearches({
  filters,
  onApply,
}: {
  filters: VacancyListParams;
  onApply: (filters: Partial<VacancyListParams>) => void;
}) {
  const role = authStore((state) => state.user?.role);
  const query = useSavedSearches(role === "CANDIDATE");
  const mutations = useSavedSearchMutations();
  const [name, setName] = useState("");
  if (role !== "CANDIDATE") return null;
  const filterPayload = Object.fromEntries(
    Object.entries(filters).filter(
      ([key, value]) =>
        key !== "page" && key !== "limit" && value !== undefined,
    ),
  );
  return (
    <section className="mt-4 rounded-2xl border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Сохранённые поиски</h2>
        <div className="flex flex-wrap gap-2">
          <input
            className="h-9 w-full min-w-0 rounded-md border bg-background px-3 text-sm"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Название поиска"
          />
          <select
            className="h-9 rounded-md border bg-background px-2 text-sm"
            id="saved-search-frequency"
            defaultValue="IMMEDIATE"
          >
            <option value="IMMEDIATE">Сразу</option>
            <option value="DAILY">Ежедневно</option>
            <option value="WEEKLY">Еженедельно</option>
          </select>
          <Button
            type="button"
            size="sm"
            disabled={!name.trim() || mutations.create.isPending}
            onClick={() => {
              const frequency = (
                document.getElementById(
                  "saved-search-frequency",
                ) as HTMLSelectElement
              ).value as "IMMEDIATE" | "DAILY" | "WEEKLY";
              mutations.create.mutate({
                name: name.trim(),
                filters: filterPayload,
                enabled: false,
                frequency,
              });
              setName("");
            }}
          >
            Сохранить
          </Button>
        </div>
      </div>
      {query.data?.length ? (
        <div className="mt-3 grid gap-2 ">
          {query.data.map((item: SavedSearchItem) => (
            <Card
              key={item.id}
              className="flex flex-col gap-2 p-2 wrap-anywhere"
            >
              <div>
                <p className="text-sm font-medium">
                  {item.name || "Без названия"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.enabled
                    ? `Уведомления: ${item.frequency === "DAILY" ? "ежедневно" : item.frequency === "WEEKLY" ? "еженедельно" : "сразу"}`
                    : "Уведомления выключены"}
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    onApply(item.filters as Partial<VacancyListParams>)
                  }
                >
                  Открыть
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    mutations.update.mutate({
                      id: item.id,
                      name: item.name,
                      filters: item.filters,
                      enabled: !item.enabled,
                      frequency: item.frequency,
                    })
                  }
                >
                  {item.enabled ? "Выключить" : "Включить"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (window.confirm("Удалить сохранённый поиск?"))
                      mutations.remove.mutate(item.id);
                  }}
                >
                  Удалить
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : null}
    </section>
  );
}
