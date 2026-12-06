import Link from "next/link";
import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface StatTileProps {
  title: string;
  value: ReactNode;
  detail: string;
  href?: string;
}

export function StatTile({ title, value, detail, href }: StatTileProps) {
  const tile = (
    <Card className="h-full gap-2 transition-colors group-hover:bg-bruma">
      <CardHeader>
        <CardDescription>{title}</CardDescription>
        <CardTitle className="text-4xl font-bold">{value}</CardTitle>
      </CardHeader>
      <CardContent className="mt-auto text-sm text-muted-foreground">{detail}</CardContent>
    </Card>
  );
  if (!href) return tile;
  return (
    <Link
      href={href}
      className="group rounded-xl focus-visible:ring-2 focus-visible:ring-accion focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      {tile}
    </Link>
  );
}
