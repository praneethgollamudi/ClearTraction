"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAnalyticsSummary, type AnalyticsSummary } from "@/lib/api";

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl">{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}

export default function AnalyticsPage() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setSummary(await getAnalyticsSummary(30));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-8">
      <div>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Visitors, activation, CAC, referral and content performance — last 30 days.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading analytics...</p>
      ) : !summary ? null : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Visitors" value={summary.totals.visitor ?? 0} />
            <StatCard label="Signups" value={summary.totals.signup ?? 0} />
            <StatCard label="Activated" value={summary.totals.activation ?? 0} />
            <StatCard
              label="CAC"
              value={summary.cac !== null ? `$${summary.cac.toFixed(2)}` : "—"}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Signups over time</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={summary.timeseries}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v: string) => v.slice(5)}
                    />
                    <YAxis yAxisId="visitors" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="conversions" orientation="right" tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line
                      yAxisId="visitors"
                      type="monotone"
                      dataKey="visitors"
                      stroke="#94a3b8"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      yAxisId="conversions"
                      type="monotone"
                      dataKey="signups"
                      stroke="#0f172a"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      yAxisId="conversions"
                      type="monotone"
                      dataKey="activation"
                      stroke="#22c55e"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="inline-block h-0.5 w-3 bg-[#94a3b8]" /> Visitors (left axis)
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-0.5 w-3 bg-[#0f172a]" /> Signups (right axis)
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-0.5 w-3 bg-[#22c55e]" /> Activated (right axis)
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Performance by source</CardTitle>
              <CardDescription>Where signups are coming from, and CAC where measurable.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Source</TableHead>
                    <TableHead>Visitors</TableHead>
                    <TableHead>Signups</TableHead>
                    <TableHead>Paid conversions</TableHead>
                    <TableHead>Spend</TableHead>
                    <TableHead>CAC</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {summary.by_source.map((row) => (
                    <TableRow key={row.source}>
                      <TableCell className="font-medium">{row.source}</TableCell>
                      <TableCell>{row.visitors}</TableCell>
                      <TableCell>{row.signups}</TableCell>
                      <TableCell>{row.paid_conversion}</TableCell>
                      <TableCell>${row.spend.toFixed(2)}</TableCell>
                      <TableCell>{row.cac !== null ? `$${row.cac.toFixed(2)}` : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Campaign performance</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Campaign</TableHead>
                      <TableHead>Sent</TableHead>
                      <TableHead>Signups</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.by_campaign.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground">
                          No campaigns yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      summary.by_campaign.map((row) => (
                        <TableRow key={row.campaign_id}>
                          <TableCell className="font-medium">{row.campaign_name}</TableCell>
                          <TableCell>{row.drafts_sent}</TableCell>
                          <TableCell>{row.signups}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Content performance</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Content</TableHead>
                      <TableHead>Visitors</TableHead>
                      <TableHead>Signups</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.by_content.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground">
                          No content yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      summary.by_content.map((row) => (
                        <TableRow key={row.content_id}>
                          <TableCell className="font-medium">
                            {row.title ?? row.type}
                          </TableCell>
                          <TableCell>{row.visitors}</TableCell>
                          <TableCell>{row.signups}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
