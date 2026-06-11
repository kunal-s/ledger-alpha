// Statutory & Disclosures — primary statements, notes with drafting status,
// DX-01 Tagwright tag suggestions and overlay flags (IFRS 18 / Pillar Two / CSRD).
import type { DisclosureStatus } from "@/types";
import { DISCLOSURE_TITLES } from "@/data/pools";
import { getGroupConsolidation } from "@/data/consolidation";
import { FLUX_LINES } from "@/data/reporting";
import { PEOPLE } from "@/data/people";
import { compactNumber } from "@/lib/format";
import { makeRng } from "@/data/rng";

const g = getGroupConsolidation("USD");
const rng = makeRng(0x5a10);

export interface OverlayFlags {
  ifrs18: boolean;
  pillarTwo: boolean;
  csrd: boolean;
}

export interface TagSuggestion {
  concept: string;
  element: string;
  confidence: number;
  applied: boolean;
}

export interface StatementLine {
  label: string;
  valueUSD: number;
  emphasis?: boolean;
}

export interface DisclosureNode {
  id: string;
  kind: "statement" | "note";
  title: string;
  standard: string;
  framework: string;
  status: DisclosureStatus;
  ownerId: string;
  tags: number;
  confidence: number;
  overlays: OverlayFlags;
  body: string[];
  lines?: StatementLine[];
  tagSuggestions: TagSuggestion[];
}

const owners = PEOPLE.filter(
  (p) => p.role === "Financial Reporting Manager" || p.role === "Tax Director"
);

const STATUS_POOL: DisclosureStatus[] = [
  "approved",
  "tagged",
  "in-review",
  "drafted",
  "not-started",
];

function overlaysFor(standard: string, framework: string, title: string): OverlayFlags {
  return {
    pillarTwo: /pillar two|ias 12/i.test(standard),
    csrd: framework === "ESRS",
    ifrs18: /revenue|segment|income/i.test(title),
  };
}

function tagSuggestionsFor(std: string): TagSuggestion[] {
  const base = std.replace(/[^A-Za-z0-9]/g, "");
  const n = rng.int(3, 5);
  const concepts = [
    "DisclosureOfDetailedInformationAboutPropertyPlantAndEquipment",
    "RevenueFromContractsWithCustomers",
    "LeaseLiabilities",
    "IncomeTaxExpenseContinuingOperations",
    "DisclosureOfMaturityAnalysisForFinancialLiabilities",
    "DisclosureOfReconciliationOfChangesInProvisions",
    "DeferredTaxLiabilities",
  ];
  return Array.from({ length: n }, () => ({
    concept: concepts[rng.int(0, concepts.length - 1)],
    element: `ifrs-full:${base}${rng.int(100, 999)}`,
    confidence: rng.range(0.78, 0.96),
    applied: rng.chance(0.45),
  }));
}

const BODY = [
  "The Group recognizes amounts in accordance with the applicable standard. Management has applied judgement in determining the carrying values disclosed below and considers the estimates to be reasonable.",
  "Movements during the period are set out in the accompanying schedule. There were no changes in accounting policy from the prior period other than as noted in the basis of preparation.",
  "Amounts are presented in the Group presentation currency. Foreign-currency balances have been translated under IAS 21 at the rates disclosed in the accounting policies.",
];

function buildNotes(): DisclosureNode[] {
  return DISCLOSURE_TITLES.map((d, i) => {
    const status = STATUS_POOL[i % STATUS_POOL.length];
    const overlays = overlaysFor(d.std, d.fw, d.title);
    return {
      id: `NOTE-${String(i + 4).padStart(2, "0")}`,
      kind: "note" as const,
      title: d.title,
      standard: d.std,
      framework: d.fw,
      status,
      ownerId: owners[i % owners.length].id,
      tags:
        status === "tagged" || status === "approved"
          ? rng.int(12, 64)
          : status === "in-review"
          ? rng.int(2, 20)
          : 0,
      confidence: rng.range(0.8, 0.95),
      overlays,
      body: BODY,
      tagSuggestions: tagSuggestionsFor(d.std),
    };
  });
}

// Primary statements
const incomeLines: StatementLine[] = FLUX_LINES.map((l) => ({
  label: l.label,
  valueUSD: l.actual,
  emphasis: ["gross", "ebit", "pbt", "ni"].includes(l.key),
}));

const balanceLines: StatementLine[] = [
  { label: "Total assets", valueUSD: g.assets, emphasis: true },
  { label: "Total liabilities", valueUSD: -g.liabilities },
  { label: "Net assets / equity", valueUSD: g.equity, emphasis: true },
  { label: "of which: CTA reserve (OCI)", valueUSD: g.cta },
  { label: "Non-controlling interests", valueUSD: g.eliminations.minorityInterest },
];

const STATEMENTS: DisclosureNode[] = [
  {
    id: "STMT-IS",
    kind: "statement",
    title: "Consolidated Income Statement",
    standard: "IAS 1 / IFRS 18",
    framework: "IFRS",
    status: "in-review",
    ownerId: owners[0].id,
    tags: 84,
    confidence: 0.94,
    overlays: { ifrs18: true, pillarTwo: false, csrd: false },
    body: [
      "Presented under the new IFRS 18 structure with defined operating, investing and financing categories and management-defined performance measures reconciled in Note 5.",
    ],
    lines: incomeLines,
    tagSuggestions: tagSuggestionsFor("IFRS18"),
  },
  {
    id: "STMT-BS",
    kind: "statement",
    title: "Consolidated Balance Sheet",
    standard: "IAS 1",
    framework: "IFRS",
    status: "in-review",
    ownerId: owners[1 % owners.length].id,
    tags: 96,
    confidence: 0.95,
    overlays: { ifrs18: false, pillarTwo: false, csrd: false },
    body: [
      "The consolidated statement of financial position reflects the Group's assets and liabilities after intercompany elimination and IAS 21 translation.",
    ],
    lines: balanceLines,
    tagSuggestions: tagSuggestionsFor("IAS1"),
  },
];

export const NOTES = buildNotes();
export const DISCLOSURE_NODES: DisclosureNode[] = [...STATEMENTS, ...NOTES];
export const nodeById = Object.fromEntries(
  DISCLOSURE_NODES.map((n) => [n.id, n])
);

export const DISCLOSURE_VIEW_STATS = {
  total: DISCLOSURE_NODES.length,
  approved: DISCLOSURE_NODES.filter((n) => n.status === "approved").length,
  inReview: DISCLOSURE_NODES.filter((n) => n.status === "in-review").length,
  tagged: DISCLOSURE_NODES.filter(
    (n) => n.status === "tagged" || n.status === "approved"
  ).length,
  pillarTwo: DISCLOSURE_NODES.filter((n) => n.overlays.pillarTwo).length,
  csrd: DISCLOSURE_NODES.filter((n) => n.overlays.csrd).length,
  ifrs18: DISCLOSURE_NODES.filter((n) => n.overlays.ifrs18).length,
  fmtValue: (v: number) => `USD ${compactNumber(v)}`,
};
