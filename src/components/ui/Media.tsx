import Image from "next/image";
import { SevaIcon } from "./Icon";
import { cn } from "@/lib/utils";

const TONES = {
  forest: "from-forest via-forest-800 to-leaf",
  leaf: "from-leaf via-forest to-forest-900",
  gold: "from-gold-600 via-forest to-forest-900",
  cream: "from-cream via-cream-200 to-gold-100",
} as const;

/**
 * Shows an uploaded photo when one exists, otherwise a designed brand panel (never a broken
 * image or a random stock placeholder). Real photos are added from the admin dashboard.
 */
export function Media({
  src, alt, icon, tone = "forest", className, sizes = "(min-width: 1024px) 33vw, 100vw", priority = false, rounded = true, label, bare = false,
}: {
  src?: string | null; alt: string; icon?: string; tone?: keyof typeof TONES; className?: string; sizes?: string; priority?: boolean; rounded?: boolean; label?: string; /** background use: no centred icon */ bare?: boolean;
}) {
  return (
    <div className={cn(!/\b(absolute|fixed)\b/.test(className ?? "") && "relative", "overflow-hidden bg-cream-200", rounded && "rounded-[var(--radius-card)]", className)}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      ) : (
        <div role="img" aria-label={alt} className={cn("grain absolute inset-0 bg-gradient-to-br", TONES[tone])}>
          <div className="leaf-pattern absolute inset-0 opacity-70" />
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-gold/20 blur-2xl" />
          <div className="absolute -bottom-16 -left-10 h-56 w-56 rounded-full bg-leaf/40 blur-3xl" />
          {!bare && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20 backdrop-blur-sm sm:h-20 sm:w-20">
              <SevaIcon name={icon} className="h-8 w-8 text-gold sm:h-10 sm:w-10" strokeWidth={1.5} />
            </span>
            {label && <span className="font-display text-lg font-medium text-white/90">{label}</span>}
          </div>}
        </div>
      )}
    </div>
  );
}
