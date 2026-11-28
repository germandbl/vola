import type { AccountRequestStatus } from "@vola/shared";
import { readPageNumber } from "@/lib/route-params";
import { AccountRequestsTable } from "./AccountRequestsTable";

interface AccountRequestsGroupContentProps {
  status: AccountRequestStatus;
  basePath: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function AccountRequestsGroupContent({ status, basePath, searchParams }: AccountRequestsGroupContentProps) {
  const page = readPageNumber((await searchParams).page);
  return <AccountRequestsTable status={status} basePath={basePath} page={page} />;
}
