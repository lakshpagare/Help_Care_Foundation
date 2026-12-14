import {
  BarChart3, CalendarDays, FolderKanban, HandCoins, HandHeart, HeartHandshake, Images, Languages, Layers, LayoutDashboard,
  Megaphone, PanelsTopLeft, Receipt, Settings, ShieldCheck, Users, type LucideProps,
} from "lucide-react";

const MAP = { BarChart3, CalendarDays, FolderKanban, HandCoins, HandHeart, HeartHandshake, Images, Languages, Layers, LayoutDashboard, Megaphone, PanelsTopLeft, Receipt, Settings, ShieldCheck, Users };

export function AdminIcon({ name, ...p }: { name: string } & LucideProps) {
  const C = MAP[name as keyof typeof MAP] ?? LayoutDashboard;
  return <C aria-hidden="true" {...p} />;
}
