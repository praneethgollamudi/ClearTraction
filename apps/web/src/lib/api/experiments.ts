import { request } from "@/lib/api/client";

export type ExperimentType = "landing_page" | "email_copy" | "cta" | "pricing" | "headline";
export type ExperimentStatus = "draft" | "running" | "completed";

export type VariantResult = {
  id: string;
  name: string;
  is_control: boolean;
  visitors: number;
  conversions: number;
  conversion_rate: number;
  is_winner: boolean;
};

export type Experiment = {
  id: string;
  name: string;
  type: ExperimentType;
  status: ExperimentStatus;
  created_at: string;
  started_at: string | null;
  ended_at: string | null;
  variants: VariantResult[];
};

export function listExperiments(): Promise<Experiment[]> {
  return request<Experiment[]>("/experiments");
}

export function createExperiment(
  name: string,
  type: ExperimentType,
  variants: { name: string; is_control: boolean }[]
): Promise<Experiment> {
  return request<Experiment>("/experiments", {
    method: "POST",
    body: JSON.stringify({ name, type, variants }),
  });
}

export function updateExperimentStatus(
  id: string,
  status: ExperimentStatus
): Promise<Experiment> {
  return request<Experiment>(`/experiments/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function recordExperimentEvent(
  experimentId: string,
  variantId: string,
  event: "visit" | "conversion"
): Promise<Experiment> {
  return request<Experiment>(`/experiments/${experimentId}/record`, {
    method: "POST",
    body: JSON.stringify({ variant_id: variantId, event }),
  });
}

export function deleteExperiment(id: string): Promise<void> {
  return request<void>(`/experiments/${id}`, { method: "DELETE" });
}
