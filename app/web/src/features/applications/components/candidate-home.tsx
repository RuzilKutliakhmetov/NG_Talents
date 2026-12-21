"use client";

import { BriefcaseBusiness, Send } from "lucide-react";
import Link from "next/link";
import { useShallow } from "zustand/react/shallow";

import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { authStore } from "@/features/auth/store";
import { cn } from "cn";

export function CandidateHome() {
  const firstName = authStore(useShallow((state) => state.user?.firstName));

  return (
    <main className="mx-auto w-full max-w-[85rem] flex-1 px-4 py-8 sm:px-6">
      <section className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-[#092c24] to-[#095e43] p-5 text-white sm:p-10 lg:p-12">
        <div aria-hidden className="absolute -top-32 right-0 -z-10 size-120 rounded-full border border-emerald-300/20 bg-radial from-emerald-500/20 to-transparent ring-48 ring-white/3 outline-1 outline-offset-80 outline-white/10" />
        <p className="mb-4 text-xs font-semibold tracking-widest text-emerald-200 uppercase">Поиск работы</p>
        <h1 className="wrap-anywhere text-3xl font-bold tracking-tight sm:text-5xl">
          {firstName ? `Здравствуйте, ${firstName}!` : "Кабинет кандидата"}
        </h1>
        <p className="mt-2 text-white/85">
          Ищите предложения и отслеживайте отклики на вакансии.
        </p>
        <form
          action="/vacancies"
          role="search"
          className="mt-8 grid max-w-4xl gap-2 rounded-2xl bg-card p-2 text-card-foreground md:grid-cols-[1fr_30%_auto]"
        >
          <input
            aria-label="Должность"
            name="title"
            placeholder="Должность"
            className="h-11 min-w-0 rounded-lg border px-3"
          />
          <input
            aria-label="Город"
            name="locationCity"
            placeholder="Любой город"
            className="h-11 min-w-0 rounded-lg border px-3"
          />
          <button className={buttonVariants({ className: "h-11" })}>
            Найти вакансии
          </button>
        </form>
      </section>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Link
          href="/vacancies?tab=recommendations"
          className={buttonVariants({ className: "sm:col-span-2" })}
        >
          Рекомендации по резюме
        </Link>
        <Card className="p-6">
          <Send aria-hidden className="size-10 rounded-xl bg-secondary p-2.5 text-primary" />
          <h2 className="text-lg font-semibold">Мои отклики</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Проверяйте статусы, историю и при необходимости отзывайте отклики.
          </p>
          <Link
            href="/candidate/applications"
            className={cn(buttonVariants({ variant: "secondary" }), "mt-5")}
          >
            Открыть отклики
          </Link>
        </Card>
        <Card className="p-6">
          <BriefcaseBusiness aria-hidden className="size-10 rounded-xl bg-blue-50 p-2.5 text-blue-700" />
          <h2 className="text-lg font-semibold">Каталог вакансий</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Просматривайте актуальные опубликованные вакансии.
          </p>
          <Link href="/vacancies" className={cn(buttonVariants(), "mt-5")}>
            Найти вакансию
          </Link>
        </Card>
      </div>
    </main>
  );
}
