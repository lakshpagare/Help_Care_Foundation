import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Facebook, Instagram, Youtube, Linkedin, XIcon as Twitter } from "@/components/ui/SocialIcons";
import { Logo } from "@/components/ui/Logo";
import { NewsletterForm } from "./forms/NewsletterForm";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import type { OrgSettings } from "@/services/settings";
import { lt } from "@/lib/utils";

export function Footer({ dict, locale, settings }: { dict: Dictionary; locale: Locale; settings: OrgSettings }) {
  const p = (s: string) => `/${locale}${s}`;
  const name = lt(settings.name, locale);
  const tagline = lt(settings.tagline, locale);
  const social = [
    { href: settings.social.facebook, label: "Facebook", Icon: Facebook },
    { href: settings.social.instagram, label: "Instagram", Icon: Instagram },
    { href: settings.social.youtube, label: "YouTube", Icon: Youtube },
    { href: settings.social.x, label: "X", Icon: Twitter },
    { href: settings.social.linkedin, label: "LinkedIn", Icon: Linkedin },
  ].filter((s) => s.href);
  const address = lt(settings.contact.address, locale);

  return (
    <footer className="relative overflow-hidden bg-forest-900 text-white/80">
      <div className="leaf-pattern absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="container-x relative">
        <div className="grid gap-8 border-b border-white/10 py-12 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">{dict.home.newsletterTitle}</h2>
            <p className="mt-2 text-white/70">{dict.home.newsletterBody}</p>
          </div>
          <NewsletterForm />
        </div>

        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo name={name} tagline={tagline} light />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/65">{lt(settings.footer.about, locale)}</p>
            {social.length > 0 && (
              <ul className="mt-6 flex gap-2" aria-label={dict.contact.follow}>
                {social.map(({ href, label, Icon }) => (
                  <li key={label}>
                    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid h-10 w-10 place-items-center rounded-full bg-white/5 ring-1 ring-white/15 transition hover:bg-gold hover:text-forest-900">
                      <Icon className="h-4 w-4" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gold">{dict.footer.quickLinks}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[["/about", dict.nav.about], ["/seva", dict.nav.seva], ["/projects", dict.nav.projects], ["/events", dict.nav.events], ["/gallery", dict.nav.gallery], ["/impact", dict.nav.impact]].map(([h, l]) => (
                <li key={h}><Link href={p(h)} className="hover:text-white">{l}</Link></li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gold">{dict.footer.getInvolved}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[["/donate", dict.nav.donate], ["/volunteer", dict.nav.volunteer], ["/request-help", dict.nav.requestHelp], ["/contact", dict.nav.contact]].map(([h, l]) => (
                <li key={h}><Link href={p(h)} className="hover:text-white">{l}</Link></li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gold">{dict.footer.contact}</h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" /><span>{address || dict.common.toBeConfigured}</span></li>
              <li className="flex gap-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />{settings.contact.phone ? <a href={`tel:${settings.contact.phone.replace(/\s/g, "")}`} className="hover:text-white">{settings.contact.phone}</a> : <span>{dict.common.toBeConfigured}</span>}</li>
              <li className="flex gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />{settings.contact.email ? <a href={`mailto:${settings.contact.email}`} className="break-all hover:text-white">{settings.contact.email}</a> : <span>{dict.common.toBeConfigured}</span>}</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 py-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {lt(settings.footer.copyright, locale)}{settings.legal.registrationNumber ? ` · ${dict.footer.registration} ${settings.legal.registrationNumber}` : ""}</p>
          <p className="flex gap-4"><span className="text-gold/80">{tagline}</span><Link href="/admin/login" className="hover:text-white">{dict.footer.admin}</Link></p>
        </div>
      </div>
    </footer>
  );
}
