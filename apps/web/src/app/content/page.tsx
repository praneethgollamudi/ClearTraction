"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  generateContent,
  listContent,
  updateContent,
  type ContentPiece,
  type ContentType,
} from "@/lib/api";

const CONTENT_TYPES: { value: ContentType; label: string }[] = [
  { value: "linkedin_post", label: "LinkedIn post" },
  { value: "x_post", label: "X post" },
  { value: "reddit_answer", label: "Reddit answer" },
  { value: "blog_article", label: "Blog article" },
  { value: "seo_page", label: "SEO page" },
  { value: "newsletter", label: "Newsletter" },
];

function statusVariant(status: ContentPiece["status"]) {
  if (status === "published") return "success" as const;
  if (status === "approved") return "warning" as const;
  return "outline" as const;
}

export default function ContentPage() {
  const [pieces, setPieces] = useState<ContentPiece[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [type, setType] = useState<ContentType>("linkedin_post");
  const [topic, setTopic] = useState("");
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setPieces(await listContent());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load content");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleGenerate() {
    if (!topic.trim()) return;
    setGenerating(true);
    setError(null);
    try {
      await generateContent(type, topic.trim());
      setTopic("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate content");
    } finally {
      setGenerating(false);
    }
  }

  async function handleStatusChange(piece: ContentPiece, status: ContentPiece["status"]) {
    setBusyId(piece.id);
    setError(null);
    try {
      await updateContent(piece.id, { status });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-8">
      <div>
        <h1 className="text-2xl font-semibold">AI Content</h1>
        <p className="text-sm text-muted-foreground">
          Generate posts, articles, and SEO pages. One click → review → publish.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Generate new draft</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[200px_1fr]">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as ContentType)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONTENT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="topic">Topic</Label>
              <Input
                id="topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="how startups find their first 100 customers"
              />
            </div>
          </div>
          <Button onClick={handleGenerate} disabled={generating || !topic.trim()}>
            {generating ? <Loader2 className="animate-spin" /> : <Sparkles />}
            Generate
          </Button>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading content...</p>
        ) : pieces.length === 0 ? (
          <p className="text-sm text-muted-foreground">No content drafts yet.</p>
        ) : (
          pieces.map((piece) => (
            <Card key={piece.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">
                    {piece.title ?? piece.topic}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="outline">
                      {CONTENT_TYPES.find((t) => t.value === piece.type)?.label}
                    </Badge>
                    <Badge variant={statusVariant(piece.status)}>{piece.status}</Badge>
                  </div>
                </div>
                <CardDescription>{piece.topic}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {piece.body}
                </p>
                <div className="flex gap-2">
                  {piece.status === "draft" && (
                    <Button
                      size="sm"
                      disabled={busyId === piece.id}
                      onClick={() => handleStatusChange(piece, "approved")}
                    >
                      Approve
                    </Button>
                  )}
                  {piece.status === "approved" && (
                    <Button
                      size="sm"
                      disabled={busyId === piece.id}
                      onClick={() => handleStatusChange(piece, "published")}
                    >
                      {busyId === piece.id ? <Loader2 className="animate-spin" /> : null}
                      Publish
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
