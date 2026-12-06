import type { TopBranch } from "@vola/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatOrderCount } from "@/lib/labels";

interface TopBranchesCardProps {
  branches: TopBranch[];
}

export function TopBranchesCard({ branches }: TopBranchesCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Sucursales con más entregas</CardTitle>
        <CardDescription>En lo que va del mes.</CardDescription>
      </CardHeader>
      <CardContent>
        {branches.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay entregas este mes.</p>
        )}
        <ol className="flex flex-col divide-y divide-linea">
          {branches.map((branch, index) => (
            <li key={branch.branchId} className="flex items-center gap-3 py-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-nube text-xs font-semibold">
                {index + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{branch.merchantName}</span>
                <span className="truncate text-sm text-muted-foreground">{branch.branchName}</span>
              </div>
              <span className="shrink-0 text-sm">{formatOrderCount(branch.deliveredCount)}</span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
