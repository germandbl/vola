import { Suspense } from "react";
import { Greeting, GreetingSkeleton } from "@/components/dashboard/Greeting";
import { HomeContent } from "@/components/home/HomeContent";
import { HomeDashboardSkeleton } from "@/components/home/HomeDashboardSkeleton";

export default function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<GreetingSkeleton />}>
        <Greeting />
      </Suspense>
      <Suspense fallback={<HomeDashboardSkeleton />}>
        <HomeContent />
      </Suspense>
    </div>
  );
}
