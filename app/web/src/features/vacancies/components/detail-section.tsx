import type { ReactNode } from "react";
export function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="text-base leading-7 text-muted-foreground">
        {children}
      </div>
    </section>
  );
}
