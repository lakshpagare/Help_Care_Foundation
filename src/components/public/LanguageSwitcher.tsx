"use client";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { LOCALES, LOCALE_COOKIE, type Locale } from "@/config/site";

const LABEL: Record<Locale, string> = { en: "EN", mr: "मराठी" };

export function LanguageSwitcher({ locale, light = false, label }: { locale: Locale; light?: boolean; label: string }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const rest = pathname.replace(/^\/(en|mr)(?=\/|$)/, "");
  return (
    <div role="group" aria-label={label} className={cn("flex items-center gap-1 rounded-full p-1 ring-1", light ? "ring-white/25" : "ring-line bg-white")}>
      <Languages className={cn("ml-1.5 h-4 w-4", light ? "text-white/70" : "text-muted")} aria-hidden="true" />
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest}`}
          hrefLang={l}
          lang={l}
          onClick={(e) => {
            document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
            // keep filters / query string when switching language
            if (window.location.search) { e.preventDefault(); router.push(`/${l}${rest}${window.location.search}`); }
          }}
          aria-current={l === locale ? "true" : undefined}
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold transition",
            l === locale ? "bg-forest text-white" : light ? "text-white/80 hover:text-white" : "text-ink/70 hover:text-forest",
          )}
        >
          {LABEL[l]}
        </Link>
      ))}
    </div>
  );
}
