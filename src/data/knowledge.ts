// Knowledge Layer — the governed RAG store the agents reason over, with an
// access/governance overlay and per-agent grounding.
import type { AppRole } from "@/types";
import { AGENTS, agentsById } from "@/data/agents";
import { makeRng } from "@/data/rng";

const rng = makeRng(0x9010);

export type Classification = "Internal" | "Confidential" | "Restricted";

export interface KnowledgeCollection {
  id: string;
  name: string;
  type: string;
  docs: number;
  chunks: number;
  lastIndexed: string;
  classification: Classification;
  accessRoles: AppRole[];
  ownerRole: string;
  reviewCadence: string;
}

const ALL_FR: AppRole[] = [
  "GL Accountant",
  "Intercompany",
  "Consolidation",
  "Financial Reporting Manager",
  "Tax Director",
  "Internal Audit",
];

export const COLLECTIONS: KnowledgeCollection[] = [
  {
    id: "kb-manual",
    name: "Group Accounting Manual",
    type: "Policies (GAP-01…GAP-30)",
    docs: 312,
    chunks: 18420,
    lastIndexed: "Today 5:48 AM",
    classification: "Internal",
    accessRoles: [...ALL_FR, "External Auditor"],
    ownerRole: "Group Controller",
    reviewCadence: "Quarterly",
  },
  {
    id: "kb-filings",
    name: "Prior-period Filings",
    type: "Statutory accounts & notes",
    docs: 1840,
    chunks: 96200,
    lastIndexed: "Wed 10 Jun 9:12 PM",
    classification: "Internal",
    accessRoles: [...ALL_FR, "External Auditor"],
    ownerRole: "Reporting Manager",
    reviewCadence: "Per close",
  },
  {
    id: "kb-audit",
    name: "Audit Memos",
    type: "Internal & external findings",
    docs: 524,
    chunks: 21380,
    lastIndexed: "Wed 10 Jun 4:30 PM",
    classification: "Confidential",
    accessRoles: ["Financial Reporting Manager", "Internal Audit", "External Auditor"],
    ownerRole: "Internal Audit",
    reviewCadence: "Per engagement",
  },
  {
    id: "kb-materiality",
    name: "Materiality Matrices",
    type: "Thresholds by entity & account",
    docs: 214,
    chunks: 6420,
    lastIndexed: "Today 6:01 AM",
    classification: "Confidential",
    accessRoles: ["Financial Reporting Manager", "Internal Audit", "Consolidation"],
    ownerRole: "Group Controller",
    reviewCadence: "Annual",
  },
  {
    id: "kb-authority",
    name: "Authority Schedules",
    type: "Delegation of authority (DoA)",
    docs: 96,
    chunks: 3120,
    lastIndexed: "Mon 8 Jun 2:15 PM",
    classification: "Restricted",
    accessRoles: ["Financial Reporting Manager", "Internal Audit"],
    ownerRole: "Company Secretary",
    reviewCadence: "Annual",
  },
  {
    id: "kb-standards",
    name: "IFRS / ESRS Standards Library",
    type: "Standards & taxonomy",
    docs: 740,
    chunks: 41200,
    lastIndexed: "Today 5:50 AM",
    classification: "Internal",
    accessRoles: [...ALL_FR, "External Auditor"],
    ownerRole: "Technical Accounting",
    reviewCadence: "On release",
  },
  {
    id: "kb-ic",
    name: "Intercompany Agreements",
    type: "Loans, services, transfer pricing",
    docs: 388,
    chunks: 14900,
    lastIndexed: "Wed 10 Jun 7:40 PM",
    classification: "Confidential",
    accessRoles: ["Intercompany", "Tax Director", "Consolidation", "Financial Reporting Manager"],
    ownerRole: "Treasury",
    reviewCadence: "Annual",
  },
  {
    id: "kb-tax",
    name: "Tax Rulings & Pillar Two",
    type: "Rulings, TP docs, GloBE guidance",
    docs: 268,
    chunks: 12640,
    lastIndexed: "Wed 10 Jun 3:05 PM",
    classification: "Restricted",
    accessRoles: ["Tax Director", "Financial Reporting Manager"],
    ownerRole: "Tax Director",
    reviewCadence: "Per ruling",
  },
];

export const collectionById = Object.fromEntries(
  COLLECTIONS.map((c) => [c.id, c])
);

// Per-agent grounding — which collections each agent reasons over.
export const AGENT_GROUNDING: Record<string, string[]> = {
  "RX-01": ["kb-manual", "kb-materiality", "kb-filings"],
  "JE-04": ["kb-manual", "kb-authority"],
  "IC-03": ["kb-manual", "kb-ic"],
  "FX-01": ["kb-manual", "kb-standards"],
  "AC-02": ["kb-manual", "kb-materiality", "kb-ic"],
  "VR-02": ["kb-filings", "kb-materiality", "kb-manual"],
  "CN-01": ["kb-manual", "kb-standards"],
  "DX-01": ["kb-standards", "kb-filings"],
  "TX-01": ["kb-tax", "kb-standards"],
};

export const AGENT_GROUNDING_LIST = AGENTS.map((a) => ({
  id: a.id,
  name: a.fullName,
  collections: (AGENT_GROUNDING[a.id] ?? []).map((cid) => collectionById[cid]),
}));

export function agentsGroundedBy(collectionId: string) {
  return Object.entries(AGENT_GROUNDING)
    .filter(([, cids]) => cids.includes(collectionId))
    .map(([aid]) => agentsById[aid]);
}

export const KNOWLEDGE_STATS = {
  collections: COLLECTIONS.length,
  docs: COLLECTIONS.reduce((s, c) => s + c.docs, 0),
  chunks: COLLECTIONS.reduce((s, c) => s + c.chunks, 0),
  restricted: COLLECTIONS.filter((c) => c.classification === "Restricted").length,
  freshness: rng.range(0.98, 0.999),
};
