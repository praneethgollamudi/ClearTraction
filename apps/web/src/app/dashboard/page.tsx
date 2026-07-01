"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getInsights, type Insight } from "@/lib/api";
import { NAV_ITEMS } from "@/lib/nav";

const FEATURE_ITEMS = NAV_ITEMS.filter(
  (item) => !["/dashboard", "/settings", "/team"].includes(item.href)
);

export default function DashboardPage() {
  const [insights, setInsights] = useState<Insight[]>([]);

  useEffect(() => {
    getInsights()
      .then((res) => setInsights(res.insights.slice(0, 3)))
      .catch(() => setInsights([]));
  }, []);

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

      {insights.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-medium">What to do next</h2>
            <Link href="/copilot" className="text-sm text-muted-foreground underline">
              View Growth Copilot
            </Link>
          </div>
          <div className="space-y-3">
            {insights.map((insight) => (
              <Card key={insight.title}>
                <CardHeader>
                  <CardTitle className="text-base">{insight.title}</CardTitle>
                  <CardDescription>{insight.detail}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="mb-3 text-lg font-medium">Explore ClearTraction</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {FEATURE_ITEMS.map((item) => (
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
