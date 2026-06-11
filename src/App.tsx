import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { AppShell } from "@/components/shell/AppShell";
import { CommandCenter } from "@/pages/CommandCenter";
import { Placeholder } from "@/pages/Placeholder";
import {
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
} from "lucide-react";

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <CommandCenter /> },
      {
        path: "queue",
        element: (
          <Placeholder
            title="My Close Queue"
            description="Tasks, exceptions and approvals routed to you for action this period."
            icon={ListChecks}
          />
        ),
      },
      {
        path: "cockpit",
        element: (
          <Placeholder
            title="Close Cockpit"
            description="End-to-end close orchestration across all 214 entities and 6 segments."
            icon={ClipboardCheck}
          />
        ),
      },
      {
        path: "journals",
        element: (
          <Placeholder
            title="Journal Entries"
            description="Agent-prepared and manual journal entries with review and posting controls."
            icon={BookOpenText}
          />
        ),
      },
      {
        path: "reconciliations",
        element: (
          <Placeholder
            title="Reconciliations"
            description="Balance-sheet account reconciliations with auto-certification and exception triage."
            icon={Scale}
          />
        ),
      },
      {
        path: "intercompany",
        element: (
          <Placeholder
            title="Intercompany"
            description="Intercompany matching, mismatch resolution and settlement across the group."
            icon={ArrowLeftRight}
          />
        ),
      },
      {
        path: "consolidation",
        element: (
          <Placeholder
            title="Consolidation"
            description="Group consolidation, eliminations, FX translation and minority interest."
            icon={Layers}
          />
        ),
      },
      {
        path: "reporting",
        element: (
          <Placeholder
            title="Management Reporting"
            description="Management packs, flux analysis and AI-drafted commentary."
            icon={BarChart3}
          />
        ),
      },
      {
        path: "disclosures",
        element: (
          <Placeholder
            title="Statutory & Disclosures"
            description="Statutory accounts and disclosure notes across IFRS, ESRS and local frameworks."
            icon={FileText}
          />
        ),
      },
      {
        path: "filings",
        element: (
          <Placeholder
            title="Filings & Tagging"
            description="Regulatory filings with XBRL / iXBRL tagging against the taxonomy."
            icon={Tags}
          />
        ),
      },
      {
        path: "agents",
        element: (
          <Placeholder
            title="Agent Fleet"
            description="The fleet of autonomous R2R agents, their maturity, scope and performance."
            icon={Bot}
          />
        ),
      },
      {
        path: "agents/studio",
        element: (
          <Placeholder
            title="Agent Studio"
            description="Author, configure and govern agent behaviors, guardrails and autonomy levels."
            icon={Wrench}
          />
        ),
      },
      {
        path: "models",
        element: (
          <Placeholder
            title="Model Hub"
            description="Fine-tuned SLMs and frontier fallbacks powering the fleet, with eval metrics."
            icon={Boxes}
          />
        ),
      },
      {
        path: "data",
        element: (
          <Placeholder
            title="Unified Data Layer"
            description="The harmonized ledger across SAP S/4HANA, Oracle Fusion and D365 source systems."
            icon={Database}
          />
        ),
      },
      {
        path: "data/mdg",
        element: (
          <Placeholder
            title="Master Data Governance"
            description="Chart of accounts, entity master and reference data governance."
            icon={ShieldCheck}
          />
        ),
      },
      {
        path: "lineage",
        element: (
          <Placeholder
            title="Lineage"
            description="End-to-end data lineage from source transaction to consolidated figure."
            icon={GitBranch}
          />
        ),
      },
      {
        path: "knowledge",
        element: (
          <Placeholder
            title="Knowledge Layer"
            description="Accounting policies, controls and institutional knowledge the agents reason over."
            icon={BookMarked}
          />
        ),
      },
      {
        path: "control",
        element: (
          <Placeholder
            title="Control Plane"
            description="Autonomy levels, guardrails, approvals and the human-in-the-loop control surface."
            icon={SlidersHorizontal}
          />
        ),
      },
      {
        path: "audit",
        element: (
          <Placeholder
            title="Audit & Evidence"
            description="Immutable evidence trail and audit workspace for internal and external auditors."
            icon={FileSearch}
          />
        ),
      },
      {
        path: "sod",
        element: (
          <Placeholder
            title="Segregation of Duties"
            description="SoD conflict monitoring across human and agent actors."
            icon={UserCheck}
          />
        ),
      },
      {
        path: "integrations",
        element: (
          <Placeholder
            title="Integrations"
            description="Source-system connectors, feeds and sync health."
            icon={Plug}
          />
        ),
      },
      {
        path: "settings",
        element: (
          <Placeholder
            title="Settings"
            description="Workspace, period and personal preferences."
            icon={Settings}
          />
        ),
      },
      {
        path: "*",
        element: (
          <Placeholder
            title="Not Found"
            description="This route does not exist in the LedgerAlpha shell."
          />
        ),
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
