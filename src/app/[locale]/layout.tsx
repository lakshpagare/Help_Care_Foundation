import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { fontVars } from "../fonts";
import { LOCALES, SITE, isLocale, type Locale } from "@/config/site";
import { getDictionary } from "@/i18n";
import { I18nProvider } from "@/i18n/client";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { getSettings } from "@/services/settings";
import { getActiveAnnouncementCampaign } from "@/services/public-data";
import { lt } from "@/lib/utils";

export const revalidate = 60;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export const viewport: Viewport = { themeColor: "#174B35", width: "device-width", initialScale: 1 };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l = (isLocale(locale) ? locale : "en") as Locale;
  const s = await getSettings();
  const title = lt(s.seo.title, l);
  return {
    metadataBase: new URL(SITE.url),
    title: { default: title, template: `%s · ${lt(s.name, l)}` },
    description: lt(s.seo.description, l),
    applicationName: lt(s.name, l),
    icons: { icon: "/icon.svg" },
    robots: { index: true, follow: true },
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [dict, settings, campaign] = await Promise.all([getDictionary(locale), getSettings(), getActiveAnnouncementCampaign()]);
  const announcement = settings.announcement.enabled && lt(settings.announcement.text, locale)
    ? { text: lt(settings.announcement.text, locale), href: settings.announcement.link || undefined }
    : campaign ? { text: lt(campaign.title, locale), href: `/${locale}/donate?purpose=${campaign.donationPurpose}` } : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NGO",
    name: lt(settings.name, locale),
    slogan: lt(settings.tagline, locale),
    url: SITE.url,
    logo: `${SITE.url}/icon.svg`,
    ...(settings.contact.email ? { email: settings.contact.email } : {}),
    ...(settings.contact.phone ? { telephone: settings.contact.phone } : {}),
    sameAs: Object.values(settings.social).filter(Boolean),
  };

  return (
    <html lang={locale} className={fontVars}>
      <body className="flex min-h-svh flex-col">
        <I18nProvider dict={dict} locale={locale}>
          <Header dict={dict} locale={locale} name={lt(settings.name, locale)} tagline={lt(settings.tagline, locale)} announcement={announcement} />
          <main id="main" className="flex-1">{children}</main>
          <Footer dict={dict} locale={locale} settings={settings} />
        </I18nProvider>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
