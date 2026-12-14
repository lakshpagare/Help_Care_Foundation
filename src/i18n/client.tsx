"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Dictionary } from "./dictionaries/en";
import type { Locale } from "@/config/site";

const Ctx = createContext<{ dict: Dictionary; locale: Locale } | null>(null);

export function I18nProvider({ dict, locale, children }: { dict: Dictionary; locale: Locale; children: ReactNode }) {
  return <Ctx.Provider value={{ dict, locale }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside I18nProvider");
  /** Translate a "validation.xxx" key (from Zod messages / API errors) or return it unchanged. */
  const tv = (msg?: string) => {
    if (!msg) return "";
    if (msg.startsWith("validation.")) {
      const k = msg.slice(11) as keyof Dictionary["validation"];
      return v.dict.validation[k] ?? msg;
    }
    return msg;
  };
  return { ...v, tv };
}

export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
