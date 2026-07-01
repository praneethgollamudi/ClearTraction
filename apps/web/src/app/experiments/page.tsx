"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";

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
  createExperiment,
  deleteExperiment,
  listExperiments,
  recordExperimentEvent,
  updateExperimentStatus,
  type Experiment,
  type ExperimentType,
} from "@/lib/api";

const EXPERIMENT_TYPES: { value: ExperimentType; label: string }[] = [
  { value: "landing_page", label: "Landing page" },
  { value: "email_copy", label: "Email copy" },
  { value: "cta", label: "CTA" },
  { value: "pricing", label: "Pricing" },
  { value: "headline", label: "Headline" },
];

export default function ExperimentsPage() {
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<ExperimentType>("headline");
  const [variantNames, setVariantNames] = useState(["Control", "Variant B"]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setExperiments(await listExperiments());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load experiments");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleCreate() {
    const names = variantNames.map((n) => n.trim()).filter(Boolean);
    if (!name.trim() || names.length < 2) return;
    setCreating(true);
    setError(null);
    try {
      await createExperiment(
        name.trim(),
        type,
        names.map((n, idx) => ({ name: n, is_control: idx === 0 }))
      );
      setDialogOpen(false);
      setName("");
      setVariantNames(["Control", "Variant B"]);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create experiment");
    } finally {
      setCreating(false);
    }
  }

  async function handleStatus(experiment: Experiment, status: Experiment["status"]) {
    setBusyId(experiment.id);
    setError(null);
    try {
      await updateExperimentStatus(experiment.id, status);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRecord(
    experiment: Experiment,
    variantId: string,
    event: "visit" | "conversion"
  ) {
    setBusyId(experiment.id);
    setError(null);
    try {
      await recordExperimentEvent(experiment.id, variantId, event);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record event");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(experiment: Experiment) {
    setBusyId(experiment.id);
    setError(null);
    try {
      await deleteExperiment(experiment.id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete experiment");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Experiments</h1>
          <p className="text-sm text-muted-foreground">
            A/B test landing pages, copy, CTAs, pricing, and headlines.
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus /> New experiment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New experiment</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="experiment-name">Name</Label>
                <Input
                  id="experiment-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Homepage headline test"
                />
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as ExperimentType)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPERIMENT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Variants</Label>
                {variantNames.map((variantName, idx) => (
                  <Input
                    key={idx}
                    value={variantName}
                    onChange={(e) =>
                      setVariantNames((prev) =>
                        prev.map((v, i) => (i === idx ? e.target.value : v))
                      )
                    }
                    placeholder={idx === 0 ? "Control" : `Variant ${idx + 1}`}
                    className="mb-2"
                  />
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setVariantNames((prev) => [...prev, `Variant ${prev.length + 1}`])}
                >
                  <Plus /> Add variant
                </Button>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleCreate} disabled={creating || !name.trim()}>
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

      <div className="space-y-4">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading experiments...</p>
        ) : experiments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No experiments yet.</p>
        ) : (
          experiments.map((experiment) => (
            <Card key={experiment.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{experiment.name}</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{experiment.type}</Badge>
                    <Badge
                      variant={
                        experiment.status === "running"
                          ? "success"
                          : experiment.status === "completed"
                            ? "secondary"
                            : "outline"
                      }
                    >
                      {experiment.status}
                    </Badge>
                  </div>
                </div>
                <CardDescription>
                  {experiment.status === "draft" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-1"
                      disabled={busyId === experiment.id}
                      onClick={() => handleStatus(experiment, "running")}
                    >
                      Start experiment
                    </Button>
                  )}
                  {experiment.status === "running" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-1"
                      disabled={busyId === experiment.id}
                      onClick={() => handleStatus(experiment, "completed")}
                    >
                      Complete experiment
                    </Button>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Variant</TableHead>
                      <TableHead>Visitors</TableHead>
                      <TableHead>Conversions</TableHead>
                      <TableHead>Rate</TableHead>
                      <TableHead className="text-right">Simulate</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {experiment.variants.map((variant) => (
                      <TableRow key={variant.id}>
                        <TableCell className="font-medium">
                          {variant.name}
                          {variant.is_control && (
                            <Badge variant="outline" className="ml-2">
                              control
                            </Badge>
                          )}
                          {variant.is_winner && (
                            <Badge variant="success" className="ml-2">
                              winner
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>{variant.visitors}</TableCell>
                        <TableCell>{variant.conversions}</TableCell>
                        <TableCell>{(variant.conversion_rate * 100).toFixed(1)}%</TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busyId === experiment.id}
                            onClick={() => handleRecord(experiment, variant.id, "visit")}
                          >
                            +Visit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busyId === experiment.id}
                            onClick={() => handleRecord(experiment, variant.id, "conversion")}
                          >
                            +Conversion
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="flex justify-end p-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyId === experiment.id}
                    onClick={() => handleDelete(experiment)}
                  >
                    <Trash2 /> Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
