"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  CERTIFICATION_TYPES,
  EMPLOYMENT_TYPES,
  VACANCY_REGIONS,
  WORK_FORMATS,
  type VacancyListParams,
} from "../types";

interface VacancyFiltersProps {
  filters: VacancyListParams;
  onChange: (updates: Partial<VacancyListParams>) => void;
  onReset: () => void;
  invalidSalaryFromUrl: boolean;
}

const selectClassName =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

const employmentLabels: Record<(typeof EMPLOYMENT_TYPES)[number], string> = {
  SHIFT: "Вахта",
  PERMANENT: "Постоянная работа",
  PROJECT: "Проектная работа",
  PART_TIME: "Частичная занятость",
  TEMPORARY: "Временная работа",
};

const regionLabels: Record<(typeof VACANCY_REGIONS)[number], string> = {
  BASHKORTOSTAN: "Башкортостан",
  KHMAO: "ХМАО",
  YANAO: "ЯНАО",
  TATARSTAN: "Татарстан",
  OTHER: "Другой регион",
};

const workFormatLabels: Record<(typeof WORK_FORMATS)[number], string> = {
  ONSITE: "На месте",
  HYBRID: "Гибридный",
  REMOTE: "Удалённый",
};

const certificationLabels: Record<
  (typeof CERTIFICATION_TYPES)[number],
  string
> = {
  A1: "A1",
  B1_1: "B1.1",
  ELECTRICAL_SAFETY: "Электробезопасность",
  NAKS: "НАКС",
  OTHER: "Другой",
};

function parseSalaryDraft(value: string): number | undefined | null {
  if (!value.trim()) return undefined;
  if (!/^\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function VacancyFilters({
  filters,
  onChange,
  onReset,
  invalidSalaryFromUrl,
}: VacancyFiltersProps) {
  const [salaryMin, setSalaryMin] = useState(
    filters.salaryMin === undefined ? "" : String(filters.salaryMin),
  );
  const [salaryMax, setSalaryMax] = useState(
    filters.salaryMax === undefined ? "" : String(filters.salaryMax),
  );

  const minValue = parseSalaryDraft(salaryMin);
  const maxValue = parseSalaryDraft(salaryMax);
  const salaryError =
    minValue === null || maxValue === null
      ? "Введите неотрицательное целое число."
      : minValue !== undefined && maxValue !== undefined && minValue > maxValue
        ? "Минимальная зарплата не может быть выше максимальной."
        : invalidSalaryFromUrl
          ? "Некорректный диапазон из адресной строки не применён."
          : undefined;

  return (
    <form
      className="grid gap-5 rounded-2xl border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (
          minValue === null ||
          maxValue === null ||
          (minValue !== undefined &&
            maxValue !== undefined &&
            minValue > maxValue)
        )
          return;
        onChange({ salaryMin: minValue, salaryMax: maxValue });
      }}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Фильтры</h2>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Сбросить фильтры"
          onClick={onReset}
        >
          <RotateCcw />
        </Button>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Уровень дохода</legend>
        <div className="flex gap-2">
          <Input
            inputMode="numeric"
            placeholder="От"
            aria-label="Зарплата от"
            value={salaryMin}
            onChange={(e) => setSalaryMin(e.target.value)}
          />
          <Input
            inputMode="numeric"
            placeholder="До"
            aria-label="Зарплата до"
            value={salaryMax}
            onChange={(e) => setSalaryMax(e.target.value)}
          />
        </div>
        {salaryError && (
          <p role="alert" className="mt-2 text-xs text-destructive">
            {salaryError}
          </p>
        )}
        <Button
          type="submit"
          className="mt-2 w-full"
          size="sm"
          variant="secondary"
        >
          Применить доход
        </Button>
      </fieldset>
      {(
        [
          {
            key: "workFormat",
            title: "Формат работы",
            options: WORK_FORMATS,
            labels: workFormatLabels,
          },
          {
            key: "employmentType",
            title: "Тип занятости",
            options: EMPLOYMENT_TYPES,
            labels: employmentLabels,
          },
        ] as const
      ).map((group) => (
        <fieldset key={group.key} className="grid gap-2 text-sm">
          <legend className="mb-2 font-semibold">{group.title}</legend>
          {Object.entries(group.labels).map(([value, label]) => (
            <label key={value} className="flex items-center gap-2">
              <input
                type="radio"
                name={group.key}
                checked={filters[group.key] === value}
                className="size-4 accent-primary"
                onChange={() => onChange({ [group.key]: value })}
              />
              {label}
            </label>
          ))}
        </fieldset>
      ))}
      <label className="space-y-1.5 text-sm font-medium">
        Регион
        <select
          className={selectClassName}
          value={filters.locationRegion ?? ""}
          onChange={(event) =>
            onChange({
              locationRegion: (event.target.value || undefined) as
                VacancyListParams["locationRegion"] | undefined,
            })
          }
        >
          <option value="">Все регионы</option>
          {VACANCY_REGIONS.map((region) => (
            <option key={region} value={region}>
              {regionLabels[region]}
            </option>
          ))}
        </select>
      </label>

      <label className="space-y-1.5 text-sm font-medium">
        Сертификат
        <select
          className={selectClassName}
          value={filters.certification ?? ""}
          onChange={(event) =>
            onChange({
              certification: (event.target.value || undefined) as
                VacancyListParams["certification"] | undefined,
            })
          }
        >
          <option value="">Любой сертификат</option>
          {CERTIFICATION_TYPES.map((type) => (
            <option key={type} value={type}>
              {certificationLabels[type]}
            </option>
          ))}
        </select>
      </label>
    </form>
  );
}
