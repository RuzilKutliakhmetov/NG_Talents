"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";

export default function PublicEmployerPage() {
  const { id } = useParams<{ id: string }>();
  const query = useQuery({ queryKey: ["public-employer", id], queryFn: async () => (await apiClient.get(`/public/employers/${encodeURIComponent(id)}`)).data, enabled: Boolean(id) });
  if (query.isPending) return <main className="mx-auto max-w-5xl p-8">Загрузка страницы работодателя…</main>;
  if (query.isError) return <main className="mx-auto max-w-5xl p-8">Работодатель не найден или страница недоступна.</main>;
  const employer = query.data;
  return <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6"><Card className="overflow-hidden"><div className="bg-primary/10 p-8"><h1 className="text-3xl font-semibold">{employer.shortName || employer.legalName}</h1>{employer.address ? <p className="mt-2 text-muted-foreground">{employer.address}</p> : null}<p className="mt-3 text-sm">Активных вакансий: {employer.vacanciesCount}</p></div><div className="space-y-8 p-6"><section><h2 className="text-xl font-semibold">О компании</h2><p className="mt-3 whitespace-pre-wrap text-muted-foreground">{employer.description || "Описание компании пока не добавлено."}</p>{employer.website ? <a className="mt-3 inline-block text-primary underline" href={employer.website} target="_blank" rel="noreferrer">Сайт компании</a> : null}</section><section><h2 className="text-xl font-semibold">Вакансии</h2><div className="mt-4 grid gap-3">{employer.vacancies.map((vacancy: { id: string; title: string; city: string | null; employmentType: string | null }) => <Card key={vacancy.id} className="p-4"><h3 className="font-semibold">{vacancy.title}</h3><p className="mt-1 text-sm text-muted-foreground">{[vacancy.city, vacancy.employmentType].filter(Boolean).join(" • ")}</p><Link className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-3")} href={`/vacancies/${vacancy.id}`}>Открыть вакансию</Link></Card>)}</div></section></div></Card></main>;
}
