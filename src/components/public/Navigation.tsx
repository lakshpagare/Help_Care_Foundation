"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavItem } from "./Header";

export function Navigation({ items, secondary, donate, labels, logo, switcher }: {
  items: NavItem[]; secondary: NavItem[]; donate: NavItem; labels: { menu: string; close: string; language: string }; logo: ReactNode; switcher: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // close menu on navigation
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [open]);

  const isActive = (href: string) => (href.split("/").length <= 2 ? pathname === href : pathname?.startsWith(href));

  return (
    <header className={cn("sticky top-0 z-50 border-b transition-all duration-300", scrolled ? "border-line bg-white/90 shadow-soft backdrop-blur-xl" : "border-transparent bg-white")}>
      <div className="container-x flex h-[72px] items-center justify-between gap-4 lg:h-20">
        {logo}
        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-0.5">
            {items.map((it) => (
              <li key={it.href}>
                <Link href={it.href} aria-current={isActive(it.href) ? "page" : undefined}
                  className={cn("relative rounded-full px-3 py-2 text-[14px] font-medium transition-colors", isActive(it.href) ? "text-forest" : "text-ink/75 hover:text-forest")}>
                  {it.label}
                  {isActive(it.href) && <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gold" />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden md:block">{switcher}</div>
          <Link href={donate.href} aria-label={donate.label} className="grid h-11 w-11 place-items-center rounded-full bg-forest text-white shadow-soft sm:hidden"><Heart className="h-4 w-4 fill-gold text-gold" aria-hidden="true" /></Link>
          <Link href={donate.href} className="btn-primary hidden px-5 sm:inline-flex"><Heart className="h-4 w-4 fill-gold text-gold" aria-hidden="true" />{donate.label}</Link>
          <button type="button" onClick={() => setOpen(true)} className="grid h-11 w-11 place-items-center rounded-full text-forest ring-1 ring-line transition hover:bg-cream xl:hidden" aria-label={labels.menu} aria-expanded={open} aria-controls="mobile-menu">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-forest-900/50 backdrop-blur-sm xl:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div
              id="mobile-menu" role="dialog" aria-modal="true" aria-label={labels.menu}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-cream shadow-lift xl:hidden"
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }}
            >
              <div className="flex h-[72px] items-center justify-between border-b border-line px-5">
                {switcher}
                <button type="button" onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full bg-white text-forest ring-1 ring-line" aria-label={labels.close}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-4">
                <ul className="space-y-1">
                  {[...items, ...secondary].map((it, i) => (
                    <motion.li key={it.href} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }}>
                      <Link href={it.href} aria-current={isActive(it.href) ? "page" : undefined}
                        className={cn("flex min-h-12 items-center rounded-xl px-4 text-[17px] font-medium", isActive(it.href) ? "bg-white text-forest shadow-soft" : "text-ink/80 hover:bg-white/70")}>
                        {it.label}
                      </Link>
                    </motion.li>
                  ))}
                </ul>
              </nav>
              <div className="border-t border-line p-5">
                <Link href={donate.href} className="btn-primary w-full"><Heart className="h-4 w-4 fill-gold text-gold" aria-hidden="true" />{donate.label}</Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
