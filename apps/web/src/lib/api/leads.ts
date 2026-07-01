import { request } from "@/lib/api/client";

export type LeadStatus = "new" | "contacted" | "qualified" | "won" | "lost";

export type Lead = {
  id: string;
  name: string | null;
  email: string;
  company: string | null;
  title: string | null;
  source: string;
  status: LeadStatus;
  score: number | null;
  qualification_notes: string | null;
  is_duplicate: boolean;
  duplicate_of_id: string | null;
  created_at: string;
  updated_at: string;
};

export type ImportSummary = {
  imported: number;
  duplicates: number;
  total_rows: number;
  errors: string[];
};

export function listLeads(includeDuplicates = false): Promise<Lead[]> {
  return request<Lead[]>(`/leads?include_duplicates=${includeDuplicates}`);
}

export function importLeadsCsv(file: File): Promise<ImportSummary> {
  const formData = new FormData();
  formData.append("file", file);
  return request<ImportSummary>("/leads/import", {
    method: "POST",
    body: formData,
  });
}

export function qualifyLead(id: string): Promise<Lead> {
  return request<Lead>(`/leads/${id}/qualify`, { method: "POST" });
}

export function qualifyAllLeads(): Promise<{ qualified: number; skipped: number }> {
  return request(`/leads/qualify-all`, { method: "POST" });
}

export function updateLead(
  id: string,
  patch: Partial<Pick<Lead, "name" | "company" | "title" | "status">>
): Promise<Lead> {
  return request<Lead>(`/leads/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteLead(id: string): Promise<void> {
  return request<void>(`/leads/${id}`, { method: "DELETE" });
}
