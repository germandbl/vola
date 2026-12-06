"use client";

import {
  Bike,
  Building2,
  ChartColumn,
  FileText,
  HandCoins,
  House,
  MapPinned,
  ReceiptText,
  ScrollText,
  UserRoundPlus,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export type NavIcon = "home" | "orders" | "drivers" | "map" | "settlements" | "invoices" | "organizations" | "accountRequests" | "auditLogs" | "reports";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIcon;
}

const NAV_ICON: Record<NavIcon, LucideIcon> = {
  home: House,
  orders: ReceiptText,
  drivers: Bike,
  map: MapPinned,
  settlements: HandCoins,
  invoices: FileText,
  organizations: Building2,
  accountRequests: UserRoundPlus,
  auditLogs: ScrollText,
  reports: ChartColumn,
};

function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface SidebarNavProps {
  items: NavItem[];
}

export function SidebarNav({ items }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const Icon = NAV_ICON[item.icon];
            return (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton asChild isActive={isNavItemActive(pathname, item.href)}>
                  <Link href={item.href}>
                    <Icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
