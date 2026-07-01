"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Sparkles, Upload } from "lucide-react";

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
  importLeadsCsv,
  listLeads,
  qualifyAllLeads,
  qualifyLead,
  updateLead,
  type ImportSummary,
  type Lead,
  type LeadStatus,
} from "@/lib/api";

const STATUS_OPTIONS: LeadStatus[] = ["new", "contacted", "qualified", "won", "lost"];

function scoreVariant(score: number | null) {
  if (score === null) return "outline" as const;
  if (score >= 70) return "success" as const;
  if (score >= 40) return "warning" as const;
  return "destructive" as const;
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [qualifyingAll, setQualifyingAll] = useState(false);
  const [qualifyingId, setQualifyingId] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    try {
      setLeads(await listLeads());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load leads");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setError(null);
    try {
      const result = await importLeadsCsv(file);
      setSummary(result);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleQualifyAll() {
    setQualifyingAll(true);
    setError(null);
    try {
      await qualifyAllLeads();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Qualification failed");
    } finally {
      setQualifyingAll(false);
    }
  }

  async function handleQualifyOne(id: string) {
    setQualifyingId(id);
    setError(null);
    try {
      await qualifyLead(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Qualification failed");
    } finally {
      setQualifyingId(null);
    }
  }

  async function handleStatusChange(id: string, status: LeadStatus) {
    setError(null);
    try {
      await updateLead(id, { status });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  const unqualifiedCount = leads.filter((lead) => lead.score === null).length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Leads</h1>
          <p className="text-sm text-muted-foreground">
            Import, qualify, score, and manage your leads.
          </p>
        </div>
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileChange}
          />
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
          >
            {importing ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Upload />
            )}
            Import CSV
          </Button>
          <Button
            onClick={handleQualifyAll}
            disabled={qualifyingAll || unqualifiedCount === 0}
          >
            {qualifyingAll ? <Loader2 className="animate-spin" /> : <Sparkles />}
            Qualify all {unqualifiedCount > 0 && `(${unqualifiedCount})`}
          </Button>
        </div>
      </div>

      {summary && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Last import</CardTitle>
            <CardDescription>
              {summary.imported} imported, {summary.duplicates} flagged as duplicates,{" "}
              {summary.total_rows} rows read.
            </CardDescription>
          </CardHeader>
          {summary.errors.length > 0 && (
            <CardContent className="text-sm text-muted-foreground">
              {summary.errors.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </CardContent>
          )}
        </Card>
      )}

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    Loading leads...
                  </TableCell>
                </TableRow>
              ) : leads.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    No leads yet. Import a CSV to get started.
                  </TableCell>
                </TableRow>
              ) : (
                leads.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell>{lead.name ?? "—"}</TableCell>
                    <TableCell>{lead.email}</TableCell>
                    <TableCell>{lead.company ?? "—"}</TableCell>
                    <TableCell>{lead.title ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant={scoreVariant(lead.score)} title={lead.qualification_notes ?? undefined}>
                        {lead.score ?? "Not scored"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={lead.status}
                        onValueChange={(value) =>
                          handleStatusChange(lead.id, value as LeadStatus)
                        }
                      >
                        <SelectTrigger size="sm" className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((status) => (
                            <SelectItem key={status} value={status}>
                              {status}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={qualifyingId === lead.id}
                        onClick={() => handleQualifyOne(lead.id)}
                      >
                        {qualifyingId === lead.id ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <Sparkles />
                        )}
                        {lead.score === null ? "Qualify" : "Re-qualify"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
