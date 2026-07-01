"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Trophy } from "lucide-react";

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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  createReferral,
  createRewardRule,
  listLeads,
  listReferrals,
  listRewardRules,
  type Lead,
  type ReferralCode,
  type RewardRule,
} from "@/lib/api";

export default function ReferralsPage() {
  const [referrals, setReferrals] = useState<ReferralCode[]>([]);
  const [rules, setRules] = useState<RewardRule[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string>("");
  const [ruleName, setRuleName] = useState("");
  const [milestone, setMilestone] = useState("5");
  const [reward, setReward] = useState("");
  const [ruleSaving, setRuleSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [referralList, ruleList, leadList] = await Promise.all([
        listReferrals(),
        listRewardRules(),
        listLeads(),
      ]);
      setReferrals(referralList);
      setRules(ruleList);
      setLeads(leadList);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load referrals");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleCreateReferral() {
    if (!selectedLeadId) return;
    setCreating(true);
    setError(null);
    try {
      await createReferral(selectedLeadId);
      setDialogOpen(false);
      setSelectedLeadId("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create referral link");
    } finally {
      setCreating(false);
    }
  }

  async function handleCreateRule() {
    if (!ruleName.trim() || !reward.trim()) return;
    setRuleSaving(true);
    setError(null);
    try {
      await createRewardRule(ruleName.trim(), Number(milestone), reward.trim());
      setRuleName("");
      setReward("");
      setMilestone("5");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create reward rule");
    } finally {
      setRuleSaving(false);
    }
  }

  const leadsWithoutReferral = leads.filter(
    (lead) => !referrals.some((r) => r.lead_id === lead.id)
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Referrals</h1>
          <p className="text-sm text-muted-foreground">
            Referral links, reward rules, milestone tracking, leaderboards.
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus /> New referral link
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create referral link</DialogTitle>
            </DialogHeader>
            <div className="space-y-2">
              <Label>Lead</Label>
              <Select value={selectedLeadId} onValueChange={setSelectedLeadId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a lead" />
                </SelectTrigger>
                <SelectContent>
                  {leadsWithoutReferral.map((lead) => (
                    <SelectItem key={lead.id} value={lead.id}>
                      {lead.name ?? lead.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button onClick={handleCreateReferral} disabled={creating || !selectedLeadId}>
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

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Trophy className="size-4" /> Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Referrer</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Clicks</TableHead>
                <TableHead>Signups</TableHead>
                <TableHead>Unlocked rewards</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : referrals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    No referral links yet.
                  </TableCell>
                </TableRow>
              ) : (
                referrals.map((referral) => (
                  <TableRow key={referral.id}>
                    <TableCell className="font-medium">
                      {referral.lead_name ?? referral.lead_email}
                    </TableCell>
                    <TableCell>
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                        {referral.code}
                      </code>
                    </TableCell>
                    <TableCell>{referral.clicks}</TableCell>
                    <TableCell>{referral.signups}</TableCell>
                    <TableCell className="space-x-1">
                      {referral.unlocked_rewards.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        referral.unlocked_rewards.map((reward) => (
                          <Badge key={reward} variant="success">
                            {reward}
                          </Badge>
                        ))
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Reward rules</CardTitle>
          <CardDescription>Milestones unlock automatically on the leaderboard above.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            {rules.length === 0 ? (
              <p className="text-sm text-muted-foreground">No reward rules yet.</p>
            ) : (
              rules.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
                >
                  <span>
                    At <strong>{rule.milestone_referrals}</strong> referrals: {rule.reward_description}
                  </span>
                </div>
              ))
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_120px_1fr_auto]">
            <Input
              placeholder="Rule name"
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
            />
            <Input
              type="number"
              min={1}
              placeholder="Milestone"
              value={milestone}
              onChange={(e) => setMilestone(e.target.value)}
            />
            <Input
              placeholder="Reward description"
              value={reward}
              onChange={(e) => setReward(e.target.value)}
            />
            <Button
              onClick={handleCreateRule}
              disabled={ruleSaving || !ruleName.trim() || !reward.trim()}
            >
              {ruleSaving && <Loader2 className="animate-spin" />}
              Add rule
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
