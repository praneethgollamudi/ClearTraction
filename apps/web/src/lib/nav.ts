import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Users,
  Megaphone,
  Sparkles,
  Share2,
  BarChart3,
  FlaskConical,
  Bot,
  Settings,
  UsersRound,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  version: string;
  live: boolean;
  description: string;
};

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    version: "V1",
    live: true,
    description: "Your North Star metric and what to do next.",
  },
  {
    label: "Leads",
    href: "/leads",
    icon: Users,
    version: "V1",
    live: true,
    description: "Import, qualify, score, and manage leads.",
  },
  {
    label: "Campaigns",
    href: "/campaigns",
    icon: Megaphone,
    version: "V2",
    live: true,
    description: "AI-drafted outreach with human approval before sending.",
  },
  {
    label: "AI Content",
    href: "/content",
    icon: Sparkles,
    version: "V3",
    live: true,
    description: "Generate posts, articles, and SEO pages. Review, then publish.",
  },
  {
    label: "Referrals",
    href: "/referrals",
    icon: Share2,
    version: "V6",
    live: true,
    description: "Referral links, reward rules, milestones, leaderboards.",
  },
  {
    label: "Analytics",
    href: "/analytics",
    icon: BarChart3,
    version: "V4",
    live: true,
    description: "Visitors, activation, CAC, referral and content performance.",
  },
  {
    label: "Experiments",
    href: "/experiments",
    icon: FlaskConical,
    version: "V7",
    live: true,
    description: "A/B test landing pages, copy, CTAs, pricing, and headlines.",
  },
  {
    label: "Growth Copilot",
    href: "/copilot",
    icon: Bot,
    version: "V5",
    live: true,
    description: "Actionable recommendations, and V8 growth memory trends.",
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    version: "",
    live: true,
    description: "Workspace and integration settings.",
  },
  {
    label: "Team",
    href: "/team",
    icon: UsersRound,
    version: "",
    live: true,
    description: "Manage teammates and roles.",
  },
];
