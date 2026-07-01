import { request } from "@/lib/api/client";

export function seedDemoData(): Promise<{ status: string }> {
  return request<{ status: string }>("/demo/seed", { method: "POST" });
}
