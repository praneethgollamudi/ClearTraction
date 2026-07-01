import { ComingSoon } from "@/components/coming-soon";
import { NAV_ITEMS } from "@/lib/nav";

const item = NAV_ITEMS.find((i) => i.href === "/campaigns")!;

export default function CampaignsPage() {
  return (
    <ComingSoon
      title={item.label}
      version={item.version}
      description={item.description}
      icon={item.icon}
    />
  );
}
