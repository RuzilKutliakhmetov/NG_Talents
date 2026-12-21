"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export function CompactPanel({ label, children, menu = false }: {
  label: string;
  children: ReactNode;
  menu?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <div className={menu ? "contents" : "min-w-0 lg:contents"}
      onKeyDown={event => {
        if (open && event.key === "Escape" && !event.defaultPrevented) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}>
      <button type="button" ref={toggle} aria-expanded={open} aria-controls={id}
        onClick={() => setOpen(value => !value)}
        className={"flex min-h-11 items-center justify-between gap-2 rounded-xl border bg-card px-3 text-sm font-semibold text-primary focus-visible:ring-2 focus-visible:ring-ring lg:hidden " + (menu ? "ml-auto" : "w-full")}>
        {label}<ChevronDown aria-hidden className={open ? "size-4 rotate-180" : "size-4"} />
      </button>
      <div id={id} onClick={event => {
        if (menu && event.target instanceof Element && event.target.closest("a")) setOpen(false);
      }} className={open ? (menu ? "flex w-full flex-wrap gap-3 lg:contents" : "mt-3 grid gap-4 lg:contents") : "hidden lg:contents"}>
        {children}
      </div>
    </div>
  );
}
