import {
  Baby,
  Watch,
  PawPrint,
  Wrench,
  Dumbbell,
  Gamepad2,
  Headphones,
  Laptop,
  Package,
  Refrigerator,
  Shirt,
  Smartphone,
  Sofa,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  celulares: Smartphone,
  informatica: Laptop,
  eletronicos: Headphones,
  games: Gamepad2,
  eletrodomesticos: Refrigerator,
  casa: Sofa,
  moda: Shirt,
  beleza: Sparkles,
  esportes: Dumbbell,
  "bebes-brinquedos": Baby,
  acessorios: Watch,
  pet: PawPrint,
  "ferramentas-auto": Wrench,
};

export function CategoryIcon({ slug, className }: { slug: string; className?: string }) {
  const Icon = ICONS[slug] ?? Package;
  return <Icon className={className} aria-hidden />;
}
