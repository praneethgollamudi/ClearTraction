"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { seedDemoData } from "@/lib/api";

export default function SettingsPage() {
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  async function handleSeed() {
    setSeeding(true);
    setSeedMessage(null);
    try {
      await seedDemoData();
      setSeedMessage("Demo data seeded — check Leads, Campaigns, Analytics, Copilot, and Experiments.");
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : "Failed to seed demo data");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 p-8">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">Workspace and integration settings.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Workspace</CardTitle>
          <CardDescription>Basic details about your startup.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="workspace-name">Workspace name</Label>
            <Input id="workspace-name" placeholder="ClearCFA" defaultValue="ClearCFA" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="api-url">API URL</Label>
            <Input
              id="api-url"
              placeholder="http://localhost:8000"
              defaultValue={process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}
              readOnly
            />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>AI Provider</CardTitle>
          <CardDescription>
            Configure <code className="rounded bg-muted px-1 py-0.5">OPENAI_API_KEY</code> on the
            API service to enable AI lead qualification, outreach drafting, and content
            generation. Without it, ClearTraction falls back to deterministic heuristics and
            templates automatically.
          </CardDescription>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Demo data</CardTitle>
          <CardDescription>
            Populate sample leads, campaigns, content, 30 days of analytics events, referrals,
            an experiment, and growth memory history so every page has something to show.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Button onClick={handleSeed} disabled={seeding}>
            {seeding && <Loader2 className="animate-spin" />}
            Seed demo data
          </Button>
          {seedMessage && <p className="text-sm text-muted-foreground">{seedMessage}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
