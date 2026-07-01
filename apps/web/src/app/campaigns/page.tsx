"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
  approveDraft,
  createCampaign,
  generateDrafts,
  listCampaigns,
  listDrafts,
  listLeads,
  rejectDraft,
  sendDraft,
  type Campaign,
  type ChannelType,
  type Draft,
  type Lead,
} from "@/lib/api";

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [busyDraftId, setBusyDraftId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<ChannelType>("email");
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [campaignList, leadList] = await Promise.all([listCampaigns(), listLeads()]);
      setCampaigns(campaignList);
      setLeads(leadList);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load campaigns");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshDrafts = useCallback(async (campaignId: string) => {
    const result = await listDrafts(campaignId);
    setDrafts(result);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (selectedCampaign) refreshDrafts(selectedCampaign.id);
  }, [selectedCampaign, refreshDrafts]);

  async function handleCreateCampaign() {
    if (!name.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const campaign = await createCampaign(name.trim(), channel);
      setName("");
      setDialogOpen(false);
      await refresh();
      setSelectedCampaign(campaign);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create campaign");
    } finally {
      setCreating(false);
    }
  }

  async function handleGenerate() {
    if (!selectedCampaign || selectedLeadIds.size === 0) return;
    setGenerating(true);
    setError(null);
    try {
      await generateDrafts(selectedCampaign.id, Array.from(selectedLeadIds));
      setSelectedLeadIds(new Set());
      await Promise.all([refresh(), refreshDrafts(selectedCampaign.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate drafts");
    } finally {
      setGenerating(false);
    }
  }

  async function handleDraftAction(draft: Draft, action: "approve" | "reject" | "send") {
    setBusyDraftId(draft.id);
    setError(null);
    try {
      if (action === "approve") await approveDraft(draft.id);
      if (action === "reject") await rejectDraft(draft.id);
      if (action === "send") await sendDraft(draft.id);
      if (selectedCampaign) {
        await Promise.all([refresh(), refreshDrafts(selectedCampaign.id)]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyDraftId(null);
    }
  }

  function toggleLead(id: string) {
    setSelectedLeadIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const eligibleLeads = leads.filter((lead) => lead.status === "qualified");

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Campaigns</h1>
          <p className="text-sm text-muted-foreground">
            AI-drafted outreach with human approval before sending.
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus /> New campaign
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New campaign</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="campaign-name">Name</Label>
                <Input
                  id="campaign-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Q3 Founders Outreach"
                />
              </div>
              <div className="space-y-2">
                <Label>Channel</Label>
                <Select value={channel} onValueChange={(v) => setChannel(v as ChannelType)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="linkedin">LinkedIn</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleCreateCampaign} disabled={creating || !name.trim()}>
                {creating && <Loader2 className="animate-spin" />}
                Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-1">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading campaigns...</p>
          ) : campaigns.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No campaigns yet. Create one to start drafting outreach.
            </p>
          ) : (
            campaigns.map((campaign) => (
              <Card
                key={campaign.id}
                className={`cursor-pointer transition-colors ${
                  selectedCampaign?.id === campaign.id ? "border-primary" : ""
                }`}
                onClick={() => setSelectedCampaign(campaign)}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{campaign.name}</CardTitle>
                    <Badge variant="outline">{campaign.channel}</Badge>
                  </div>
                  <CardDescription>
                    {campaign.draft_count} drafts · {campaign.sent_count} sent
                  </CardDescription>
                </CardHeader>
              </Card>
            ))
          )}
        </div>

        <div className="space-y-4 lg:col-span-2">
          {!selectedCampaign ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                Select a campaign to generate and review drafts.
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Generate drafts for {selectedCampaign.name}
                  </CardTitle>
                  <CardDescription>
                    Select qualified leads to draft a {selectedCampaign.channel} message for.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {eligibleLeads.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No qualified leads yet — qualify leads on the Leads page first.
                    </p>
                  ) : (
                    <div className="max-h-48 space-y-1 overflow-y-auto">
                      {eligibleLeads.map((lead) => (
                        <label
                          key={lead.id}
                          className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-accent"
                        >
                          <input
                            type="checkbox"
                            checked={selectedLeadIds.has(lead.id)}
                            onChange={() => toggleLead(lead.id)}
                          />
                          {lead.name ?? lead.email}
                          <span className="text-muted-foreground">{lead.company}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  <Button
                    onClick={handleGenerate}
                    disabled={generating || selectedLeadIds.size === 0}
                  >
                    {generating ? <Loader2 className="animate-spin" /> : <Sparkles />}
                    Generate {selectedLeadIds.size > 0 && `(${selectedLeadIds.size})`}
                  </Button>
                </CardContent>
              </Card>

              <div className="space-y-3">
                {drafts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No drafts yet for this campaign.</p>
                ) : (
                  drafts.map((draft) => (
                    <Card key={draft.id}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">
                            {draft.lead_name ?? draft.lead_email}
                          </CardTitle>
                          <Badge
                            variant={
                              draft.status === "sent"
                                ? "success"
                                : draft.status === "approved"
                                  ? "warning"
                                  : draft.status === "rejected"
                                    ? "destructive"
                                    : "outline"
                            }
                          >
                            {draft.status}
                          </Badge>
                        </div>
                        {draft.subject && (
                          <CardDescription className="font-medium text-foreground">
                            {draft.subject}
                          </CardDescription>
                        )}
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                          {draft.body}
                        </p>
                        <div className="flex gap-2">
                          {draft.status === "pending" && (
                            <>
                              <Button
                                size="sm"
                                disabled={busyDraftId === draft.id}
                                onClick={() => handleDraftAction(draft, "approve")}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyDraftId === draft.id}
                                onClick={() => handleDraftAction(draft, "reject")}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {draft.status === "approved" && (
                            <Button
                              size="sm"
                              disabled={busyDraftId === draft.id}
                              onClick={() => handleDraftAction(draft, "send")}
                            >
                              {busyDraftId === draft.id ? (
                                <Loader2 className="animate-spin" />
                              ) : null}
                              Send
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
