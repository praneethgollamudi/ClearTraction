import { request } from "@/lib/api/client";

export type ContentType =
  | "linkedin_post"
  | "x_post"
  | "reddit_answer"
  | "blog_article"
  | "seo_page"
  | "newsletter";

export type ContentStatus = "draft" | "approved" | "published";

export type ContentPiece = {
  id: string;
  type: ContentType;
  topic: string;
  title: string | null;
  body: string;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

export function listContent(): Promise<ContentPiece[]> {
  return request<ContentPiece[]>("/content");
}

export function generateContent(type: ContentType, topic: string): Promise<ContentPiece> {
  return request<ContentPiece>("/content/generate", {
    method: "POST",
    body: JSON.stringify({ type, topic }),
  });
}

export function updateContent(
  id: string,
  patch: Partial<Pick<ContentPiece, "title" | "body" | "status">>
): Promise<ContentPiece> {
  return request<ContentPiece>(`/content/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteContent(id: string): Promise<void> {
  return request<void>(`/content/${id}`, { method: "DELETE" });
}
