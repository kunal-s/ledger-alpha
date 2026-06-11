import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { AppShell } from "@/components/shell/AppShell";
import { CommandCenter } from "@/pages/CommandCenter";
import { UnifiedDataLayer } from "@/pages/UnifiedDataLayer";
import { AgentFleet } from "@/pages/AgentFleet";
import { AgentDetail } from "@/pages/AgentDetail";
import { Reconciliations } from "@/pages/Reconciliations";
import { ReconciliationDetail } from "@/pages/ReconciliationDetail";
import { Consolidation } from "@/pages/Consolidation";
import { ConsolidationEntity } from "@/pages/ConsolidationEntity";
import { ControlPlane } from "@/pages/ControlPlane";
import { ControlActionDetail } from "@/pages/ControlActionDetail";
import { Lineage } from "@/pages/Lineage";
import { LineageTrace } from "@/pages/LineageTrace";
import { Cockpit } from "@/pages/Cockpit";
import { CockpitPhase } from "@/pages/CockpitPhase";
import { Journals } from "@/pages/Journals";
import { JournalDetail } from "@/pages/JournalDetail";
import { Intercompany } from "@/pages/Intercompany";
import { IntercompanyDetail } from "@/pages/IntercompanyDetail";
import { Queue } from "@/pages/Queue";
import { Reporting } from "@/pages/Reporting";
import { Disclosures } from "@/pages/Disclosures";
import { Filings } from "@/pages/Filings";
import { Models } from "@/pages/Models";
import { Mdg } from "@/pages/Mdg";
import { Knowledge } from "@/pages/Knowledge";
import { AgentStudio } from "@/pages/AgentStudio";
import { Audit } from "@/pages/Audit";
import { Sod } from "@/pages/Sod";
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
        element: <Queue />,
      },
      {
        path: "cockpit",
        element: <Cockpit />,
      },
      {
        path: "cockpit/phase/:id",
        element: <CockpitPhase />,
      },
      {
        path: "journals",
        element: <Journals />,
      },
      {
        path: "journals/:id",
        element: <JournalDetail />,
      },
      {
        path: "reconciliations",
        element: <Reconciliations />,
      },
      {
        path: "reconciliations/:id",
        element: <ReconciliationDetail />,
      },
      {
        path: "intercompany",
        element: <Intercompany />,
      },
      {
        path: "intercompany/:id",
        element: <IntercompanyDetail />,
      },
      {
        path: "consolidation",
        element: <Consolidation />,
      },
      {
        path: "consolidation/entity/:id",
        element: <ConsolidationEntity />,
      },
      {
        path: "reporting",
        element: <Reporting />,
      },
      {
        path: "disclosures",
        element: <Disclosures />,
      },
      {
        path: "filings",
        element: <Filings />,
      },
      {
        path: "agents",
        element: <AgentFleet />,
      },
      {
        path: "agents/:id",
        element: <AgentDetail />,
      },
      {
        path: "agents/studio",
        element: <AgentStudio />,
      },
      {
        path: "models",
        element: <Models />,
      },
      {
        path: "data",
        element: <UnifiedDataLayer />,
      },
      {
        path: "data/mdg",
        element: <Mdg />,
      },
      {
        path: "lineage",
        element: <Lineage />,
      },
      {
        path: "lineage/:figureId",
        element: <LineageTrace />,
      },
      {
        path: "knowledge",
        element: <Knowledge />,
      },
      {
        path: "control",
        element: <ControlPlane />,
      },
      {
        path: "control/action/:id",
        element: <ControlActionDetail />,
      },
      {
        path: "audit",
        element: <Audit />,
      },
      {
        path: "sod",
        element: <Sod />,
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
