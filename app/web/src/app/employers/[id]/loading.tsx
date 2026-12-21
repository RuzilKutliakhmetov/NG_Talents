import { Skeleton } from "@/components/ui/skeleton";

export default function LoadingEmployer() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8" role="status">
      <span className="sr-only">Загрузка страницы работодателя…</span>
      <Skeleton className="h-56 rounded-2xl" />
    </main>
  );
}
