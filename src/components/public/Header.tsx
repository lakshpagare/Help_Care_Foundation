import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { Navigation } from "./Navigation";
import { AnnouncementBar } from "./AnnouncementBar";
import { LanguageSwitcher } from "./LanguageSwitcher";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/config/site";

export type NavItem = { href: string; label: string };

export function Header({ dict, locale, name, tagline, announcement }: {
  dict: Dictionary; locale: Locale; name: string; tagline: string; announcement?: { text: string; href?: string } | null;
}) {
  const p = (s: string) => `/${locale}${s}`;
  const items: NavItem[] = [
    { href: p(""), label: dict.nav.home },
    { href: p("/about"), label: dict.nav.about },
    { href: p("/seva"), label: dict.nav.seva },
    { href: p("/projects"), label: dict.nav.projects },
    { href: p("/events"), label: dict.nav.events },
    { href: p("/gallery"), label: dict.nav.gallery },
    { href: p("/impact"), label: dict.nav.impact },
    { href: p("/contact"), label: dict.nav.contact },
  ];
  const secondary: NavItem[] = [
    { href: p("/volunteer"), label: dict.nav.volunteer },
    { href: p("/request-help"), label: dict.nav.requestHelp },
  ];
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow-lift">{dict.nav.skip}</a>
      {announcement?.text && <AnnouncementBar text={announcement.text} href={announcement.href} />}
      <Navigation
        items={items}
        secondary={secondary}
        donate={{ href: p("/donate"), label: dict.nav.donate }}
        labels={{ menu: dict.nav.menu, close: dict.nav.close, language: dict.nav.language }}
        logo={<Link href={p("")} aria-label={name} className="min-w-0"><Logo name={name} tagline={tagline} /></Link>}
        switcher={<LanguageSwitcher locale={locale} label={dict.nav.language} />}
      />
    </>
  );
}
