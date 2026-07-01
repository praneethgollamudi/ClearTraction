import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const PLACEHOLDER_TEAM = [
  { name: "You", role: "Owner" },
];

export default function TeamPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 p-8">
      <div>
        <h1 className="text-2xl font-semibold">Team</h1>
        <p className="text-sm text-muted-foreground">Manage teammates and roles.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
          <CardDescription>Invite teammates once multi-user support ships.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {PLACEHOLDER_TEAM.map((member) => (
            <div
              key={member.name}
              className="flex items-center justify-between rounded-md border px-3 py-2"
            >
              <span className="text-sm font-medium">{member.name}</span>
              <Badge variant="outline">{member.role}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
