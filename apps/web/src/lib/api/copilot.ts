import { request } from "@/lib/api/client";

export type Insight = {
  title: string;
  detail: string;
  category: "content" | "channel" | "referral" | "experiment" | "lead";
  severity: "info" | "positive" | "warning";
};

export type CopilotResponse = {
  insights: Insight[];
  generated_at: string;
};

export function getInsights(): Promise<CopilotResponse> {
  return request<CopilotResponse>("/copilot/insights");
}
