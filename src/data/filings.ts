// Filings & Tagging — filing tracker by jurisdiction/taxonomy/deadline and a
// tag-drift check vs prior period.
import { PEOPLE } from "@/data/people";
import { makeRng } from "@/data/rng";

const rng = makeRng(0x6f10);

export type FilingStatus =
  | "not-started"
  | "in-progress"
  | "tagged"
  | "filed"
  | "overdue";

export type Taxonomy = "IFRS 2025" | "ESEF" | "MCA" | "US-GAAP" | "Local";

export interface Filing {
  id: string;
  jurisdiction: string;
  regulator: string;
  entity: string;
  taxonomy: Taxonomy;
  deadline: string; // label
  deadlineSort: number;
  status: FilingStatus;
  tagsApplied: number;
  ownerId: string;
  agentId?: string;
}

const owners = PEOPLE.filter(
  (p) => p.role === "Financial Reporting Manager" || p.role === "Tax Director"
);

const DEFS: Omit<
  Filing,
  "id" | "ownerId" | "tagsApplied" | "agentId" | "deadlineSort"
>[] = [
  { jurisdiction: "United Kingdom", regulator: "FCA · Companies House", entity: "Continental Group plc", taxonomy: "ESEF", deadline: "30 Sep 2026", status: "in-progress" },
  { jurisdiction: "European Union", regulator: "ESMA", entity: "Continental Renewables B.V.", taxonomy: "ESEF", deadline: "30 Sep 2026", status: "in-progress" },
  { jurisdiction: "India", regulator: "MCA (Registrar of Companies)", entity: "Continental Infrastructure Pvt Ltd", taxonomy: "MCA", deadline: "27 Jun 2026", status: "tagged" },
  { jurisdiction: "Germany", regulator: "Bundesanzeiger", entity: "Continental Materials GmbH", taxonomy: "ESEF", deadline: "14 Jun 2026", status: "overdue" },
  { jurisdiction: "United Arab Emirates", regulator: "ADGM", entity: "Continental Ports & Logistics UAE LLC", taxonomy: "IFRS 2025", deadline: "31 Jul 2026", status: "in-progress" },
  { jurisdiction: "Singapore", regulator: "ACRA", entity: "Continental Logistics Singapore Pte Ltd", taxonomy: "IFRS 2025", deadline: "18 Jun 2026", status: "tagged" },
  { jurisdiction: "United States", regulator: "SEC (Form 20-F)", entity: "Continental Energy USA Inc.", taxonomy: "US-GAAP", deadline: "30 Sep 2026", status: "not-started" },
  { jurisdiction: "Brazil", regulator: "CVM", entity: "Continental Cement Brazil Ltda", taxonomy: "Local", deadline: "29 Jun 2026", status: "in-progress" },
  { jurisdiction: "India", regulator: "MCA (Registrar of Companies)", entity: "Continental Power India Pvt Ltd", taxonomy: "MCA", deadline: "27 Jun 2026", status: "in-progress" },
  { jurisdiction: "France", regulator: "AMF", entity: "Continental Consumer France SAS", taxonomy: "ESEF", deadline: "10 Jun 2026", status: "filed" },
  { jurisdiction: "Netherlands", regulator: "AFM", entity: "Continental Renewables B.V.", taxonomy: "ESEF", deadline: "31 Jul 2026", status: "not-started" },
  { jurisdiction: "Group (CSRD)", regulator: "ESMA · ESRS", entity: "Continental Group plc", taxonomy: "ESEF", deadline: "30 Sep 2026", status: "in-progress" },
];

export const FILINGS: Filing[] = DEFS.map((d, i) => ({
  ...d,
  id: `FIL-FY26-${String(i + 1).padStart(3, "0")}`,
  deadlineSort: parseInt(d.deadline.replace(/\D/g, "").slice(0, 4) || "9999"),
  tagsApplied:
    d.status === "filed" || d.status === "tagged"
      ? rng.int(180, 940)
      : d.status === "in-progress"
      ? rng.int(20, 220)
      : 0,
  ownerId: owners[i % owners.length].id,
  agentId: d.taxonomy === "US-GAAP" || d.taxonomy === "Local" ? undefined : "DX-01",
}));

export const FILING_STATS = {
  total: FILINGS.length,
  filed: FILINGS.filter((f) => f.status === "filed").length,
  overdue: FILINGS.filter((f) => f.status === "overdue").length,
  inProgress: FILINGS.filter((f) => f.status === "in-progress").length,
  tagged: FILINGS.filter((f) => f.status === "tagged").length,
};

// ----------------------------------------------------------------------------
// Tag-drift check vs prior period
// ----------------------------------------------------------------------------
export type DriftType = "new" | "changed" | "removed" | "unchanged";

export interface TagDrift {
  concept: string;
  priorTag: string;
  currentTag: string;
  type: DriftType;
  count: number;
  note: string;
}

export const TAG_DRIFT: TagDrift[] = [
  {
    concept: "Revenue from contracts with customers",
    priorTag: "ifrs-full:Revenue",
    currentTag: "ifrs-full:Revenue",
    type: "unchanged",
    count: 0,
    note: "Stable across periods.",
  },
  {
    concept: "Operating profit (IFRS 18 category)",
    priorTag: "—",
    currentTag: "ifrs-full:OperatingProfitLossIFRS18",
    type: "new",
    count: 14,
    note: "New IFRS 18 management-performance measure element.",
  },
  {
    concept: "Pillar Two top-up tax",
    priorTag: "—",
    currentTag: "ifrs-full:PillarTwoIncomeTaxExpense",
    type: "new",
    count: 6,
    note: "New under IAS 12 Pillar Two amendment.",
  },
  {
    concept: "Lease liabilities — maturity",
    priorTag: "ifrs-full:LeaseLiabilities",
    currentTag: "ifrs-full:LeaseLiabilitiesMaturityAnalysis",
    type: "changed",
    count: 9,
    note: "Remapped to the 2025 taxonomy element.",
  },
  {
    concept: "Cash flow hedge reserve",
    priorTag: "ifrs-full:CashFlowHedgeReserve",
    currentTag: "ifrs-full:CashFlowHedgeReserve",
    type: "unchanged",
    count: 0,
    note: "Stable across periods.",
  },
  {
    concept: "Goodwill — deprecated breakdown",
    priorTag: "ifrs-full:GoodwillGross",
    currentTag: "—",
    type: "removed",
    count: 3,
    note: "Deprecated in IFRS 2025 taxonomy; rolled into net.",
  },
  {
    concept: "Deferred tax by category",
    priorTag: "ifrs-full:DeferredTaxLiabilities",
    currentTag: "ifrs-full:DeferredTaxLiabilitiesByType",
    type: "changed",
    count: 11,
    note: "Element refined; re-tag required.",
  },
  {
    concept: "Climate transition disclosures",
    priorTag: "—",
    currentTag: "esrs:ClimateChangeMitigation",
    type: "new",
    count: 22,
    note: "New ESRS E1 (CSRD) extension taxonomy.",
  },
];

export const DRIFT_STATS = {
  total: TAG_DRIFT.reduce((s, d) => s + d.count, 0),
  new: TAG_DRIFT.filter((d) => d.type === "new").reduce((s, d) => s + d.count, 0),
  changed: TAG_DRIFT.filter((d) => d.type === "changed").reduce(
    (s, d) => s + d.count,
    0
  ),
  removed: TAG_DRIFT.filter((d) => d.type === "removed").reduce(
    (s, d) => s + d.count,
    0
  ),
};
