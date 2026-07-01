import { request } from "@/lib/api/client";

export type DailyMetric = {
  date: string;
  visitors: number;
  signups: number;
  activation: number;
  paid_conversion: number;
};

export type SourceMetric = {
  source: string;
  visitors: number;
  signups: number;
  paid_conversion: number;
  spend: number;
  cac: number | null;
};

export type CampaignPerformance = {
  campaign_id: string;
  campaign_name: string;
  channel: string;
  drafts_sent: number;
  signups: number;
};

export type ContentPerformance = {
  content_id: string;
  title: string | null;
  type: string;
  visitors: number;
  signups: number;
};

export type AnalyticsSummary = {
  totals: Record<string, number>;
  cac: number | null;
  timeseries: DailyMetric[];
  by_source: SourceMetric[];
  by_campaign: CampaignPerformance[];
  by_content: ContentPerformance[];
};

export function getAnalyticsSummary(days = 30): Promise<AnalyticsSummary> {
  return request<AnalyticsSummary>(`/analytics/summary?days=${days}`);
}
