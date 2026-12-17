"use client";

import { useEffect, type ReactNode } from "react";
import { watchSession } from "@/features/auth/session-sync";

interface SessionProviderProps {
  children: ReactNode;
}

export function SessionProvider({ children }: SessionProviderProps) {
  useEffect(() => watchSession(), []);
  return children;
}
