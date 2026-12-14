import Link from "next/link";
import { Megaphone } from "lucide-react";

export function AnnouncementBar({ text, href }: { text: string; href?: string }) {
  if (!text) return null;
  const inner = (
    <span className="flex items-center justify-center gap-2 text-center">
      <Megaphone className="hidden h-4 w-4 shrink-0 text-gold sm:block" aria-hidden="true" />
      <span className="line-clamp-2 sm:line-clamp-1">{text}</span>
    </span>
  );
  return (
    <div className="bg-forest-900 px-4 py-2 text-[13px] font-medium text-white/90">
      {href ? <Link href={href} className="block hover:text-white">{inner}</Link> : inner}
    </div>
  );
}
