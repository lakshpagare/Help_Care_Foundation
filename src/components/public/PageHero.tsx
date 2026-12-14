import { Breadcrumb } from "./Breadcrumb";
import { Media } from "@/components/ui/Media";
import type { ReactNode } from "react";

/** Inner-page hero: deep green band with optional photo, breadcrumb, title and subtitle. */
export function PageHero({ title, subtitle, crumbs, image, icon, children }: {
  title: string; subtitle?: string; crumbs: { label: string; href?: string }[]; image?: string | null; icon?: string; children?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-forest-900">
      {image ? (
        <Media src={image} alt="" rounded={false} priority sizes="100vw" className="absolute inset-0 -z-10 opacity-45" />
      ) : (
        <div className="grain absolute inset-0 -z-10 bg-gradient-to-br from-forest-900 via-forest to-leaf">
          <div className="leaf-pattern absolute inset-0" />
          <div className="absolute -right-24 top-0 h-80 w-80 rounded-full bg-gold/15 blur-3xl" />
        </div>
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-900/90 via-forest-900/40 to-transparent" />
      <div className="container-x pb-14 pt-12 sm:pb-20 sm:pt-16 lg:pb-24 lg:pt-20">
        <Breadcrumb items={crumbs} />
        <h1 className="h-display mt-5 max-w-3xl text-4xl leading-[1.1] text-white sm:text-5xl lg:text-6xl">{title}</h1>
        {subtitle && <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">{subtitle}</p>}
        {children}
      </div>
      {icon && !image && null}
    </section>
  );
}
