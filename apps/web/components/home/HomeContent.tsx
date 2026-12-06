import { canViewOrders } from "@vola/shared";
import { WelcomeEmptyState } from "@/components/dashboard/WelcomeEmptyState";
import { getCurrentUser } from "@/lib/current-user";
import { HomeDashboard } from "./HomeDashboard";

// Los números salen de las órdenes: quien no ve órdenes ve la bienvenida.
export async function HomeContent() {
  const user = await getCurrentUser();
  if (!canViewOrders(user)) return <WelcomeEmptyState />;
  return <HomeDashboard />;
}
