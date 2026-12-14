"use client";
import Image from "next/image";
import { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { PublicMedia } from "@/services/public-data";
import { lt } from "@/lib/utils";

export function ImageLightbox({ items, index, onClose, onIndex, locale }: { items: PublicMedia[]; index: number; onClose: () => void; onIndex: (i: number) => void; locale: string }) {
  const m = items[index];
  const prev = () => onIndex((index - 1 + items.length) % items.length);
  const next = () => onIndex((index + 1) % items.length);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  });
  const title = lt(m.title, locale);
  return (
    <div role="dialog" aria-modal="true" aria-label={title || "Media viewer"} className="fixed inset-0 z-[90] flex flex-col bg-forest-900/95 backdrop-blur" onClick={onClose}>
      <div className="flex items-center justify-between p-4 text-white">
        <span className="text-sm text-white/70">{index + 1} / {items.length}</span>
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X className="h-5 w-5" /></button>
      </div>
      <div className="relative flex-1" onClick={(e) => e.stopPropagation()}>
        {m.type === "video" ? (
          <video key={m.url} src={m.url} controls autoPlay playsInline className="absolute inset-0 m-auto max-h-full max-w-full" />
        ) : (
          <Image key={m.url} src={m.url} alt={title} fill sizes="100vw" className="object-contain" />
        )}
        {items.length > 1 && (
          <>
            <button type="button" onClick={prev} aria-label="Previous" className="absolute left-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-6"><ChevronLeft /></button>
            <button type="button" onClick={next} aria-label="Next" className="absolute right-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-6"><ChevronRight /></button>
          </>
        )}
      </div>
      {title && <p className="p-4 text-center text-white/85" onClick={(e) => e.stopPropagation()}>{title}</p>}
    </div>
  );
}
