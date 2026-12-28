"use client";
import { useSyncExternalStore } from "react";
import { authStore } from "@/features/auth/store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import Link from "next/link";
const defaults = { limit: 10, compact: false, advance: true };
export function useModeratorPreferences() {
  const id = authStore((s) => s.user?.id);
  const key = "moderation.preferences." + id;
  const raw = useSyncExternalStore(
    (cb) => {
      window.addEventListener("storage", cb);
      window.addEventListener("moderation-preferences", cb);
      return () => {
        window.removeEventListener("storage", cb);
        window.removeEventListener("moderation-preferences", cb);
      };
    },
    () => {
      try {
        return localStorage.getItem(key) || "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  let prefs = defaults;
  try {
    const p = JSON.parse(raw);
    prefs = {
      limit: [10, 20, 50].includes(p.limit) ? p.limit : defaults.limit,
      compact: p.compact === true,
      advance: p.advance !== false,
    };
  } catch {}
  return {
    prefs,
    update: (value: Partial<typeof defaults>) => {
      try {
        localStorage.setItem(key, JSON.stringify({ ...prefs, ...value }));
        window.dispatchEvent(new Event("moderation-preferences"));
      } catch {}
    },
  };
}
export function ModeratorWorkspacePreferences() {
  const { prefs, update } = useModeratorPreferences();
  return (
    <Card>
      <CardContent className="gap-4 pt-4">
      <div className="flex items-center justify-between gap-4 text-sm">
        <span>Вакансий на странице</span>
        <Select
          value={String(prefs.limit)}
          onValueChange={(value) => {
            if (value) update({ limit: Number(value) });
          }}
        >
          <SelectTrigger aria-label="Вакансий на странице" className="w-24">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[10, 20, 50].map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <label className="flex items-center gap-3 text-sm">
        <Switch
          checked={prefs.compact}
          onCheckedChange={(compact) => update({ compact })}
        />{" "}
        Свёрнутое меню
      </label>
      <label className="flex items-center gap-3 text-sm">
        <Switch
          checked={prefs.advance}
          onCheckedChange={(advance) => update({ advance })}
        />{" "}
        После решения переходить к следующей вакансии
      </label>
      <p className="text-sm text-muted-foreground">
        Настройки сохраняются для вашей учётной записи в этом браузере.
      </p>
      <Button
        variant="link"
        className="h-auto w-fit p-0"
        nativeButton={false}
        render={<Link href="/notifications/preferences" />}
      >
        Настроить уведомления
      </Button>
      </CardContent>
    </Card>
  );
}
