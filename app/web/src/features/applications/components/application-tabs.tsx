import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
const tabs = {
  applications: "Отклики",
  offers: "Предложения",
  calendar: "Собеседования",
};
export function ApplicationTabs({ active }: { active: keyof typeof tabs }) {
  return (
    <nav aria-label="Разделы откликов" className="mb-6 flex flex-wrap gap-2">
      {Object.entries(tabs).map(([key, title]) => (
        <Link
          key={key}
          href={"/candidate/" + (key === "offers" ? "invitations" : key)}
          aria-current={key === active ? "page" : undefined}
          className={buttonVariants({
            variant: key === active ? "default" : "ghost",
            size: "sm",
          })}
        >
          {title}
        </Link>
      ))}
    </nav>
  );
}
