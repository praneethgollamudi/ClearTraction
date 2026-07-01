import { request } from "@/lib/api/client";

export type ChannelType = "email" | "linkedin";
export type CampaignStatus = "draft" | "active" | "paused" | "completed";
export type DraftStatus = "pending" | "approved" | "sent" | "rejected";

export type Campaign = {
  id: string;
  name: string;
  channel: ChannelType;
  status: CampaignStatus;
  created_at: string;
  updated_at: string;
  draft_count: number;
  approved_count: number;
  sent_count: number;
};

export type Draft = {
  id: string;
  campaign_id: string;
  lead_id: string;
  lead_name: string | null;
  lead_email: string | null;
  channel: ChannelType;
  subject: string | null;
  body: string;
  status: DraftStatus;
  created_at: string;
  approved_at: string | null;
  sent_at: string | null;
};

export function listCampaigns(): Promise<Campaign[]> {
  return request<Campaign[]>("/campaigns");
}

export function createCampaign(name: string, channel: ChannelType): Promise<Campaign> {
  return request<Campaign>("/campaigns", {
    method: "POST",
    body: JSON.stringify({ name, channel }),
  });
}

export function generateDrafts(campaignId: string, leadIds: string[]): Promise<Draft[]> {
  return request<Draft[]>(`/campaigns/${campaignId}/generate`, {
    method: "POST",
    body: JSON.stringify({ lead_ids: leadIds }),
  });
}

export function listDrafts(campaignId?: string): Promise<Draft[]> {
  const query = campaignId ? `?campaign_id=${campaignId}` : "";
  return request<Draft[]>(`/drafts${query}`);
}

export function updateDraft(
  id: string,
  patch: Partial<Pick<Draft, "subject" | "body">>
): Promise<Draft> {
  return request<Draft>(`/drafts/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function approveDraft(id: string): Promise<Draft> {
  return request<Draft>(`/drafts/${id}/approve`, { method: "POST" });
}

export function rejectDraft(id: string): Promise<Draft> {
  return request<Draft>(`/drafts/${id}/reject`, { method: "POST" });
}

export function sendDraft(id: string): Promise<Draft> {
  return request<Draft>(`/drafts/${id}/send`, { method: "POST" });
}
