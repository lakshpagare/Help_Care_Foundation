import {
  GraduationCap, HeartHandshake, Stethoscope, Soup, PawPrint, Home, Sprout, HandHeart, Users, Leaf, type LucideProps,
} from "lucide-react";

const MAP = { GraduationCap, HeartHandshake, Stethoscope, Soup, PawPrint, Home, Sprout, HandHeart, Users, Leaf };

export function SevaIcon({ name, ...props }: { name?: string } & LucideProps) {
  const C = MAP[(name as keyof typeof MAP) || "HandHeart"] ?? HandHeart;
  return <C aria-hidden="true" {...props} />;
}
