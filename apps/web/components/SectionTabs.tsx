"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface SectionTab {
  href: string;
  label: string;
}

interface SectionTabsProps {
  label: string;
  tabs: SectionTab[];
}

// Son enlaces entre páginas, no pestañas con paneles: un lector de pantalla los anuncia como navegación
// y aria-current marca en cuál estás.
export function SectionTabs({ label, tabs }: SectionTabsProps) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4">
      <ul className="flex w-fit gap-1 pb-1.5">
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={pathname === tab.href ? "page" : undefined}
              className="relative inline-flex h-8 items-center rounded-md px-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:bg-foreground after:opacity-0 hover:text-foreground focus-visible:ring-2 focus-visible:ring-accion focus-visible:outline-none aria-[current=page]:text-foreground aria-[current=page]:after:opacity-100"
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
