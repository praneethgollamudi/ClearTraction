"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, TrendingDown, TrendingUp, Minus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { computeSnapshot, getInsights, listTrends, type Insight, type LearningTrend } from "@/lib/api";

function severityVariant(severity: Insight["severity"]) {
  if (severity === "positive") return "success" as const;
  if (severity === "warning") return "warning" as const;
  return "outline" as const;
}

function TrendIcon({ direction }: { direction: LearningTrend["trend_direction"] }) {
  if (direction === "up") return <TrendingUp className="size-4 text-emerald-600" />;
  if (direction === "down") return <TrendingDown className="size-4 text-red-600" />;
  return <Minus className="size-4 text-muted-foreground" />;
}

export default function CopilotPage() {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [trends, setTrends] = useState<LearningTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [insightsRes, trendsRes] = await Promise.all([getInsights(), listTrends()]);
      setInsights(insightsRes.insights);
      setTrends(trendsRes);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Growth Copilot");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleComputeSnapshot() {
    setComputing(true);
    setError(null);
    try {
      await computeSnapshot();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to compute snapshot");
    } finally {
      setComputing(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 p-8">
      <div>
        <h1 className="text-2xl font-semibold">Growth Copilot</h1>
        <p className="text-sm text-muted-foreground">
          Actionable recommendations instead of dashboards alone — informed by Growth Memory (V8).
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div>
        <h2 className="mb-3 text-lg font-medium">Recommendations</h2>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : (
          <div className="space-y-3">
            {insights.map((insight) => (
              <Card key={insight.title}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{insight.title}</CardTitle>
                    <Badge variant={severityVariant(insight.severity)}>{insight.category}</Badge>
                  </div>
                  <CardDescription>{insight.detail}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-medium">Growth Memory</h2>
            <p className="text-sm text-muted-foreground">
              How channels and content types are trending over time, based on your own history.
            </p>
          </div>
          <Button onClick={handleComputeSnapshot} disabled={computing}>
            {computing && <Loader2 className="animate-spin" />}
            Record this week&apos;s snapshot
          </Button>
        </div>

        {trends.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No history yet — record snapshots weekly to build a trend, or seed demo data in Settings.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {trends.map((trend) => (
              <Card key={`${trend.category}-${trend.key}`}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base capitalize">
                      {trend.key.replace("_", " ")}
                    </CardTitle>
                    <TrendIcon direction={trend.trend_direction} />
                  </div>
                  <CardDescription>
                    {trend.category === "channel" ? "Channel" : "Content type"} ·{" "}
                    {trend.metric_name.replace("_", " ")}
                    {trend.change_pct !== null && (
                      <span className="ml-1 font-medium text-foreground">
                        {trend.change_pct > 0 ? "+" : ""}
                        {trend.change_pct}% over {trend.snapshots.length} snapshots
                      </span>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end gap-1">
                    {trend.snapshots.map((snapshot) => (
                      <div
                        key={snapshot.id}
                        className="w-6 rounded-t bg-primary/70"
                        style={{ height: `${Math.max(4, snapshot.metric_value * 300)}px` }}
                        title={`${(snapshot.metric_value * 100).toFixed(1)}%`}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
