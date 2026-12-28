"use client";
import {
  useNotificationPreferences,
  useUpdateNotificationPreference,
} from "@/features/notifications/hooks";
import { ModeratorWorkspacePreferences } from "../components/moderator-workspace-preferences";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { normalizeApiError } from "@/lib/api/api-error";
import { Dashboard } from "./dashboard";
import { Journal, Employers, Profile } from "./lists";
import { Feedback } from "./shared";
import type { ReactNode } from "react";

export function ModeratorSettingsPage() {
  const query = useNotificationPreferences();
  const save = useUpdateNotificationPreference();
  const pref = query.data?.find((row) => row.type === "VACANCY_SUBMITTED");
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Настройки</h1>
      <Card>
        <CardHeader>
          <CardTitle>Уведомления</CardTitle>
        </CardHeader>
        <CardContent>
        <Feedback query={query} />
        {pref ? (
          <>
            <label className="flex items-center gap-3 text-sm font-medium">
              <Switch
                checked={pref.enabled}
                disabled={save.isPending || query.isError}
                onCheckedChange={(enabled) =>
                  save.mutate({ type: pref.type, enabled })
                }
              />
              Уведомления о новых заявках
            </label>
            <p className="mt-2 text-sm text-muted-foreground">
              Присылать уведомления в кабинете при первой и повторной подаче
              вакансии.
            </p>
          </>
        ) : (
          query.isSuccess && <p>Настройка уведомлений пока недоступна.</p>
        )}
        {save.isPending && <p role="status">Сохранение…</p>}
        {save.isSuccess && <p role="status">Настройка сохранена</p>}
        {save.isError && (
          <p role="alert">
            {normalizeApiError(save.error).message} Изменение не сохранено.
          </p>
        )}
        </CardContent>
      </Card>
      <section className="grid gap-3">
        <h2 className="text-xl font-semibold tracking-tight">
          Настройки рабочего места
        </h2>
        <ModeratorWorkspacePreferences />
      </section>
    </>
  );
}
export function ModerationSectionLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-svh bg-muted/40">
      <main className="mx-auto w-full max-w-[96rem] space-y-4 p-3 md:p-4">
        {children}
      </main>
    </div>
  );
}


export { Dashboard as ModerationDashboardPage } from "./dashboard";
export {
  Journal as ModerationAuditPage,
  Employers as ModerationEmployersPage,
  Profile as ModerationEmployerDetailsPage,
} from "./lists";

/** Compatibility export for the legacy component; new routes render pages directly. */
export function Sections({ kind, id }: { kind: "overview" | "employers" | "audit" | "settings"; id?: string }) {
  return (
    <ModerationSectionLayout>
      {kind === "overview" ? <Dashboard /> : kind === "audit" ? <Journal /> : kind === "settings" ? <ModeratorSettingsPage /> : id ? <Profile id={id} /> : <Employers />}
    </ModerationSectionLayout>
  );
}

/** @deprecated Routes should render their page component directly. */
