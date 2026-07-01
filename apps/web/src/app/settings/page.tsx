import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SettingsPage() {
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
            API service to enable AI lead qualification. Without it, ClearTraction falls back to
            heuristic scoring automatically.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
