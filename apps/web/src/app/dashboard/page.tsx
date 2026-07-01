import Link from "next/link";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { NAV_ITEMS } from "@/lib/nav";

export default function DashboardPage() {
  const upcoming = NAV_ITEMS.filter((item) => !item.live);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 p-8">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          The operating system that tells you exactly what to do next to grow.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardDescription>North Star Metric</CardDescription>
          <CardTitle className="text-3xl">Weekly Qualified Signups</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Everything in ClearTraction optimizes for this single metric. Import and qualify
            leads on the{" "}
            <Link href="/leads" className="font-medium text-foreground underline">
              Leads
            </Link>{" "}
            page to get started.
          </p>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-medium">Coming up on the roadmap</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {upcoming.map((item) => (
            <Link key={item.href} href={item.href}>
              <Card className="h-full transition-colors hover:bg-accent/50">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{item.label}</CardTitle>
                    <Badge variant="outline">{item.version}</Badge>
                  </div>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
