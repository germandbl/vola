"use client";

import * as Sentry from "@sentry/nextjs";
import { RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";

interface DashboardErrorProps {
  error: Error & { digest?: string };
  retry: () => void;
}

export default function DashboardError({ error, retry }: DashboardErrorProps) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <Empty role="alert" className="border border-solid bg-card">
      <EmptyHeader>
        <EmptyTitle className="text-lg font-semibold text-destructive">No pudimos cargar tu panel</EmptyTitle>
        <EmptyDescription>
          Puede ser un problema de conexión. Probá de nuevo en un momento.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" onClick={retry}>
          <RotateCw data-icon="inline-start" />
          Reintentar
        </Button>
      </EmptyContent>
    </Empty>
  );
}
