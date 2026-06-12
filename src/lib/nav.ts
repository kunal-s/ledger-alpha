import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  ListChecks,
  ClipboardCheck,
  BookOpenText,
  Scale,
  ArrowLeftRight,
  Layers,
  BarChart3,
  FileText,
  Tags,
  Bot,
  Wrench,
  Boxes,
  Database,
  ShieldCheck,
  GitBranch,
  BookMarked,
  SlidersHorizontal,
  FileSearch,
  UserCheck,
  Plug,
  Settings,
  MessagesSquare,
} from "lucide-react";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** badge count surfaced on the item (optional) */
  badge?: number;
}

export interface NavGroup {
  /** undefined = no header (pinned section) */
  header?: string;
  items: NavItem[];
}

// EXACT order / grouping per A5.
export const NAV_TOP: NavItem[] = [
  { label: "Command Center", to: "/", icon: LayoutDashboard },
  { label: "My Close Queue", to: "/queue", icon: ListChecks, badge: 24 },
];

export const NAV_GROUPS: NavGroup[] = [
  {
    header: "Close & Execution",
    items: [
      { label: "Close Cockpit", to: "/cockpit", icon: ClipboardCheck },
      { label: "Journal Entries", to: "/journals", icon: BookOpenText },
      { label: "Reconciliations", to: "/reconciliations", icon: Scale },
      { label: "Intercompany", to: "/intercompany", icon: ArrowLeftRight },
      { label: "Resolution Hub", to: "/resolution", icon: MessagesSquare, badge: 23 },
      { label: "Consolidation", to: "/consolidation", icon: Layers },
    ],
  },
  {
    header: "Reporting & Disclosure",
    items: [
      { label: "Management Reporting", to: "/reporting", icon: BarChart3 },
      { label: "Statutory & Disclosures", to: "/disclosures", icon: FileText },
      { label: "Filings & Tagging", to: "/filings", icon: Tags },
    ],
  },
  {
    header: "Agentic AI",
    items: [
      { label: "Agent Fleet", to: "/agents", icon: Bot },
      { label: "Agent Studio", to: "/agents/studio", icon: Wrench },
      { label: "Model Hub", to: "/models", icon: Boxes },
    ],
  },
  {
    header: "Data & Knowledge",
    items: [
      { label: "Unified Data Layer", to: "/data", icon: Database },
      { label: "Master Data Governance", to: "/data/mdg", icon: ShieldCheck },
      { label: "Lineage", to: "/lineage", icon: GitBranch },
      { label: "Knowledge Layer", to: "/knowledge", icon: BookMarked },
    ],
  },
  {
    header: "Governance & Trust",
    items: [
      { label: "Control Plane", to: "/control", icon: SlidersHorizontal },
      { label: "Audit & Evidence", to: "/audit", icon: FileSearch },
      { label: "Segregation of Duties", to: "/sod", icon: UserCheck },
    ],
  },
];

export const NAV_BOTTOM: NavItem[] = [
  { label: "Integrations", to: "/integrations", icon: Plug },
  { label: "Settings", to: "/settings", icon: Settings },
];

// Flat list for route registration / lookup.
export const ALL_NAV_ITEMS: NavItem[] = [
  ...NAV_TOP,
  ...NAV_GROUPS.flatMap((g) => g.items),
  ...NAV_BOTTOM,
];
