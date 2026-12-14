"use client";
import Image from "next/image";
import { useState } from "react";
import { Play } from "lucide-react";
import { ImageLightbox } from "./ImageLightbox";
import type { PublicMedia } from "@/services/public-data";
import { lt } from "@/lib/utils";

/** Responsive masonry grid (CSS columns) with keyboard-accessible lightbox. */
export function GalleryGrid({ items, locale, demoLabel }: { items: PublicMedia[]; locale: string; demoLabel: string }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div className="columns-2 gap-3 sm:gap-4 md:columns-3 lg:columns-4">
        {items.map((m, i) => {
          const title = lt(m.title, locale) || "Gallery item";
          const ratio = m.width && m.height ? m.height / m.width : [1.25, 0.75, 1, 1.4][i % 4];
          return (
            <button key={m._id} type="button" onClick={() => setOpen(i)} aria-label={title}
              className="group relative mb-3 block w-full overflow-hidden rounded-2xl bg-cream-200 sm:mb-4" style={{ aspectRatio: `1 / ${ratio}` }}>
              {m.type === "video" ? (
                <>
                  {m.thumbnailUrl ? <Image src={m.thumbnailUrl} alt={title} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover" /> : <video src={m.url} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />}
                  <span className="absolute inset-0 grid place-items-center bg-black/20"><span className="grid h-14 w-14 place-items-center rounded-full bg-white/90 text-forest"><Play className="h-6 w-6 fill-current" /></span></span>
                </>
              ) : (
                <Image src={m.url} alt={title} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition duration-500 group-hover:scale-105" />
              )}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 text-left text-sm font-medium text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">{title}</span>
              {m.isDemo && <span className="absolute left-2 top-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{demoLabel}</span>}
            </button>
          );
        })}
      </div>
      {open !== null && <ImageLightbox items={items} index={open} onClose={() => setOpen(null)} onIndex={setOpen} locale={locale} />}
    </>
  );
}
