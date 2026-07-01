import { request } from "@/lib/api/client";

export type LearningSnapshot = {
  id: string;
  category: string;
  key: string;
  metric_name: string;
  metric_value: number;
  sample_size: number;
  period_start: string;
  period_end: string;
  created_at: string;
};

export type LearningTrend = {
  category: string;
  key: string;
  metric_name: string;
  snapshots: LearningSnapshot[];
  trend_direction: "up" | "down" | "flat";
  change_pct: number | null;
};

export function listTrends(): Promise<LearningTrend[]> {
  return request<LearningTrend[]>("/memory/trends");
}

export function computeSnapshot(): Promise<LearningSnapshot[]> {
  return request<LearningSnapshot[]>("/memory/snapshot", { method: "POST" });
}
