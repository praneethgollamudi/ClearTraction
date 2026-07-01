import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { LucideIcon } from "lucide-react";

export function ComingSoon({
  title,
  version,
  description,
  icon: Icon,
}: {
  title: string;
  version: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <Card className="max-w-md">
        <CardHeader>
          <div className="mb-2 flex items-center gap-2">
            <Icon className="size-5 text-muted-foreground" />
            <Badge variant="outline">{version}</Badge>
          </div>
          <CardTitle className="text-xl">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            This part of the roadmap hasn&apos;t shipped yet. Follow along in{" "}
            <code className="rounded bg-muted px-1 py-0.5">ROADMAP.md</code>.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
