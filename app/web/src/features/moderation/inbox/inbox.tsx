"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  ListFilter,
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  TriangleAlert,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { EMPLOYMENT_TYPES, VACANCY_REGIONS } from "@/features/vacancies/types";
import {
  formatSalary,
  getRegionLabel,
  getEmploymentLabel,
} from "@/features/vacancies/lib";
import { useWorkspaceQueue } from "../hooks";
import { useListState, groups } from "../queue-state";
import {
  tabs,
  Status,
  Company,
  date,
  elapsed,
  shortWarning,
} from "./presentation";
import { ReviewDialog } from "./review-dialog";
import "./workspace.css";

export function Inbox() {
  return <Queue />;
}
function Queue() {
  const { params, href } = useListState();
  const search = useSearchParams();
  const rawId = search.get("preview") ?? "";
  const preview = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(rawId)
    ? rawId
    : null;
  const router = useRouter();
  const launch = useRef<HTMLButtonElement | null>(null);
  const [filters, toggle] = useState(false);
  const { data, isError, isFetching, refetch, dataUpdatedAt } =
    useWorkspaceQueue(params);
  const total = data?.meta.total ?? 0,
    page = data?.meta.page ?? 1,
    limit = data?.meta.limit ?? 10,
    last = Math.max(1, data?.meta.totalPages ?? 1);
  const group = params.get("group") || "ALL";
  const extra = [
    "locationRegion",
    "employmentType",
    "from",
    "to",
    "employerId",
    "status",
  ].filter((k) => params.has(k)).length;
  function go(changes: Record<string, string>, replace = false) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes))
      if (v) next.set(k, v);
      else next.delete(k);
    router[replace ? "replace" : "push"]("/moderator/inbox?" + next, {
      scroll: false,
    });
  }
  useEffect(() => {
    if (page > last && !preview) {
      const p = new URLSearchParams(search);
      p.set("page", String(last));
      router.replace("/moderator/inbox?" + p, { scroll: false });
    }
  }, [page, last, preview, search, router]);
  useEffect(() => {
    if (!preview && launch.current) {
      if (launch.current.isConnected) launch.current.focus();
      else document.getElementById("inbox-title")?.focus();
      launch.current = null;
    }
  }, [preview]);
  return (
    <div className="vm vm-live">
      <main>
        {rawId && !preview && (
          <p role="alert">
            Некорректный номер заявки.{" "}
            <button onClick={() => go({ preview: "" }, true)}>
              Вернуться к списку
            </button>
          </p>
        )}
        <div className="vm-line">
          <p className="vm-kicker">Кабинет модератора</p>
          <button disabled={isFetching} onClick={() => refetch()}>
            <RefreshCw />
            Обновить
          </button>
        </div>
        <h1 id="inbox-title" tabIndex={-1}>
          Модерация вакансий
        </h1>
        <p>Просматривайте заявки и принимайте решения о публикации</p>
        <div className="vm-box vm-tabs">
          {Object.entries(tabs).map(([key, title]) => (
            <button
              key={key}
              aria-pressed={key === group}
              onClick={() =>
                go({
                  scope: "all",
                  group: key === "ALL" ? "" : key,
                  status: "",
                  page: "",
                })
              }
            >
              {title}
              <small>{data?.counts[key] ?? "…"}</small>
            </button>
          ))}
        </div>
        <form
          key={params.toString()}
          className="vm-box vm-tools"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            if (
              fd.get("from") &&
              fd.get("to") &&
              String(fd.get("from")) > String(fd.get("to"))
            ) {
              toast.error("Начало периода не может быть позже окончания");
              return;
            }
            go({
              ...Object.fromEntries(
                Array.from(fd, ([k, v]) => [k, String(v).trim()]),
              ),
              page: "",
            });
          }}
        >
          <div className="vm-search">
            <button type="submit" aria-label="Искать">
              <Search />
            </button>
            <input
              name="search"
              maxLength={200}
              aria-label="Поиск по вакансиям"
              defaultValue={params.get("search") || ""}
              placeholder="Название, ID или компания"
            />
          </div>
          <button
            className="vm-btn"
            type="button"
            aria-expanded={filters}
            onClick={() => toggle(!filters)}
          >
            <ListFilter />
            Фильтры {extra || ""}
          </button>
          <label className="vm-btn">
            <ArrowDownUp />
            <select
              name="direction"
              aria-label="Сортировка"
              defaultValue={params.get("direction") || "asc"}
              onChange={(e) => e.target.form?.requestSubmit()}
            >
              <option value="asc">Сначала старые</option>
              <option value="desc">Сначала новые</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              toggle(false);
              router.push("/moderator/inbox?limit=" + limit);
            }}
          >
            Сбросить
          </button>
          {filters && (
            <div className="vm-actions">
              <select
                className="vm-btn"
                name="locationRegion"
                aria-label="Регион"
                defaultValue={params.get("locationRegion") || ""}
              >
                <option value="">Все регионы</option>
                {VACANCY_REGIONS.map((k) => (
                  <option key={k} value={k}>
                    {getRegionLabel(k)}
                  </option>
                ))}
              </select>
              <select
                className="vm-btn"
                name="employmentType"
                aria-label="Занятость"
                defaultValue={params.get("employmentType") || ""}
              >
                <option value="">Любая занятость</option>
                {EMPLOYMENT_TYPES.map((k) => (
                  <option key={k} value={k}>
                    {getEmploymentLabel(k)}
                  </option>
                ))}
              </select>
              <label>
                С{" "}
                <input
                  type="date"
                  name="from"
                  defaultValue={params.get("from") || ""}
                />
              </label>
              <label>
                По{" "}
                <input
                  type="date"
                  name="to"
                  defaultValue={params.get("to") || ""}
                />
              </label>
              <select
                className="vm-btn"
                name="group"
                aria-label="Группа"
                defaultValue={params.get("group") || ""}
              >
                <option value="">Все статусы</option>
                {Object.entries(groups).map(([k, label]) => (
                  <option value={k} key={k}>
                    {label}
                  </option>
                ))}
              </select>
              <button className="vm-btn vm-blue">Применить</button>
            </div>
          )}
        </form>
        {isError && (
          <p role="alert">
            Не удалось обновить очередь. {data && "Данные могли измениться."}{" "}
            <button onClick={() => refetch()}>Повторить</button>
          </p>
        )}
        {!data && !isError && <p role="status">Загрузка вакансий…</p>}
        {data && (
          <div className="vm-box vm-table">
            <table>
              <thead>
                <tr>
                  {[
                    "ID",
                    "Должность",
                    "Компания",
                    "Город",
                    "Зарплата",
                    "Поступила",
                    "Ожидание",
                    "Статус",
                    "Предупреждения",
                    "Действия",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((v) => {
                  const name = v.employer.shortName || v.employer.legalName;
                  const active = ["FIRST", "REPEAT"].includes(v.group);
                  const warnings = v.warnings;
                  return (
                    <tr key={v.id}>
                      <td>
                        <button
                          title={"Скопировать " + v.id}
                          onClick={() =>
                            navigator.clipboard.writeText(v.id).then(
                              () => toast.success("ID скопирован"),
                              () => toast.error("Не удалось скопировать ID"),
                            )
                          }
                        >
                          {v.id.slice(0, 8)}
                        </button>
                      </td>
                      <td>
                        <strong>{v.title}</strong>
                      </td>
                      <td>
                        <div className="vm-row">
                          <Company name={name} />
                          {name}
                        </div>
                      </td>
                      <td>
                        {v.locationCity ||
                          getRegionLabel(v.locationRegion) ||
                          "—"}
                      </td>
                      <td>
                        {formatSalary(v.salaryMin, v.salaryMax, v.currency)}
                      </td>
                      <td>{date(v.round?.submittedAt)}</td>
                      <td>
                        {active
                          ? elapsed(v.round?.submittedAt, dataUpdatedAt)
                          : "—"}
                      </td>
                      <td>
                        <Status group={v.group} />
                      </td>
                      <td>
                        {!warnings ? (
                          "Нет данных"
                        ) : warnings.length ? (
                          <div
                            className="vm-row vm-warn"
                            title={warnings[0].message}
                          >
                            <TriangleAlert />
                            {shortWarning[warnings[0].type] || "Проверить"}
                            {warnings.length > 1
                              ? " +" + (warnings.length - 1)
                              : ""}
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <div className="vm-row">
                          <button
                            onClick={(e) => {
                              launch.current = e.currentTarget;
                              go({ preview: v.id });
                            }}
                          >
                            {active && v.availableActions.length
                              ? "Проверить"
                              : "Открыть"}
                          </button>
                          <Link
                            title="Полная карточка"
                            aria-label={"Полная карточка " + v.title}
                            href={href({}, v.id)}
                          >
                            •••
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!total && <p>Вакансий по выбранным условиям нет.</p>}
            <div className="vm-line">
              <span>
                {total ? (page - 1) * limit + 1 : 0}–
                {Math.min(page * limit, total)} из {total}
              </span>
              <label>
                На странице
                <select
                  className="vm-btn"
                  value={limit}
                  onChange={(e) => go({ limit: e.target.value, page: "" })}
                >
                  {[10, 20, 50].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <div className="vm-row">
                <button
                  disabled={page <= 1}
                  aria-label="Назад"
                  onClick={() => go({ page: String(page - 1) })}
                >
                  <ChevronLeft />
                </button>
                {page} / {last}
                <button
                  disabled={page >= last}
                  aria-label="Далее"
                  onClick={() => go({ page: String(page + 1) })}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
          </div>
        )}
        {preview && (
          <ReviewDialog
            key={preview}
            id={preview}
            close={() => go({ preview: "" }, true)}
          />
        )}
      </main>
    </div>
  );
}
