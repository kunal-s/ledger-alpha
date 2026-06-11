// Lineage — trace any disclosed figure backward to source:
// disclosed note → consolidated figure → entity journal → source document.
import { ENTITIES, entitiesById } from "@/data/entities";
import { FUNCTIONAL_TO_USD } from "@/lib/fx";
import { compactNumber } from "@/lib/format";
import { makeRng } from "@/data/rng";

export type LineageKind = "disclosure" | "consolidated" | "journal" | "source";

export interface LineageDetail {
  label: string;
  value: string;
}

export interface LineageNode {
  id: string;
  kind: LineageKind;
  level: 0 | 1 | 2 | 3;
  title: string;
  subtitle: string;
  valueUSD?: number;
  ref: string;
  route?: string;
  details: LineageDetail[];
}

export interface LineageEdge {
  from: string;
  to: string;
}

export interface DisclosedFigure {
  id: string;
  label: string;
  note: string;
  statement: "Balance Sheet" | "Income Statement" | "Notes";
  standard: string;
  account: string;
  segment: string;
  valueUSD: number;
}

export interface Lineage {
  figure: DisclosedFigure;
  nodes: LineageNode[];
  edges: LineageEdge[];
}

// Curated registry of traceable disclosed figures.
export const FIGURES: DisclosedFigure[] = [
  {
    id: "FIG-REVENUE",
    label: "Revenue from contracts with customers",
    note: "Note 4",
    statement: "Income Statement",
    standard: "IFRS 15",
    account: "4000 · Revenue",
    segment: "Group",
    valueUSD: 675_482_910_000,
  },
  {
    id: "FIG-TRADE-RECV",
    label: "Trade receivables",
    note: "Note 12",
    statement: "Balance Sheet",
    standard: "IFRS 9",
    account: "1210 · Trade Receivables",
    segment: "Group",
    valueUSD: 48_209_441_000,
  },
  {
    id: "FIG-LEASE-LIAB",
    label: "Lease liabilities",
    note: "Note 19",
    statement: "Balance Sheet",
    standard: "IFRS 16",
    account: "2310 · Lease Liabilities",
    segment: "Group",
    valueUSD: 21_884_512_000,
  },
  {
    id: "FIG-IC-RECV",
    label: "Intercompany receivables (pre-elimination)",
    note: "Note 27",
    statement: "Notes",
    standard: "IAS 24",
    account: "1250 · Intercompany Receivables",
    segment: "Group",
    valueUSD: 26_174_903_000,
  },
  {
    id: "FIG-PPE",
    label: "Property, plant & equipment",
    note: "Note 14",
    statement: "Balance Sheet",
    standard: "IAS 16",
    account: "1510 · PP&E",
    segment: "Group",
    valueUSD: 184_551_270_000,
  },
  {
    id: "FIG-ACCRUALS",
    label: "Accrued liabilities",
    note: "Note 22",
    statement: "Balance Sheet",
    standard: "IAS 37",
    account: "2110 · Accrued Liabilities",
    segment: "Group",
    valueUSD: 12_640_733_000,
  },
  {
    id: "FIG-DEFERRED-TAX",
    label: "Deferred tax liability",
    note: "Note 11",
    statement: "Balance Sheet",
    standard: "IAS 12",
    account: "2410 · Deferred Tax Liability",
    segment: "Group",
    valueUSD: 9_318_204_000,
  },
  {
    id: "FIG-CASH",
    label: "Cash & cash equivalents",
    note: "Note 18",
    statement: "Balance Sheet",
    standard: "IAS 7",
    account: "1010 · Cash & Cash Equivalents",
    segment: "Group",
    valueUSD: 73_902_551_000,
  },
];

export const figureById = Object.fromEntries(FIGURES.map((f) => [f.id, f]));

// Map a GL account code to the disclosed figure it rolls into, so "trace"
// links across the app (Reconciliations, Control Plane, Command Center) can
// deep-link straight into the matching lineage.
export const ACCOUNT_FIGURE: Record<string, string> = {
  "1010": "FIG-CASH",
  "1210": "FIG-TRADE-RECV",
  "1250": "FIG-IC-RECV",
  "1510": "FIG-PPE",
  "2110": "FIG-ACCRUALS",
  "2310": "FIG-LEASE-LIAB",
  "2410": "FIG-DEFERRED-TAX",
  "4000": "FIG-REVENUE",
};

export function figureForAccount(code: string): string | undefined {
  return ACCOUNT_FIGURE[code];
}

/** Deterministically pick a figure id from an arbitrary seed string. */
export function pickFigureId(seed: string): string {
  const h = seed.split("").reduce((s, c) => s + c.charCodeAt(0), 0);
  return FIGURES[h % FIGURES.length].id;
}

const SOURCE_KINDS = [
  { t: "Vendor invoice", p: "INV" },
  { t: "Sales invoice", p: "SI" },
  { t: "Bank statement", p: "BS" },
  { t: "Lease contract", p: "CTR" },
  { t: "Goods receipt", p: "GR" },
  { t: "Purchase order", p: "PO" },
];

// Synthesize a figure for an unknown id so deep links always resolve.
function synthFigure(figureId: string): DisclosedFigure {
  const rng = makeRng(
    0x10c8 + figureId.split("").reduce((s, c) => s + c.charCodeAt(0), 0)
  );
  return {
    id: figureId,
    label: "Traced figure",
    note: `Note ${rng.int(4, 30)}`,
    statement: "Notes",
    standard: "IFRS",
    account: "—",
    segment: "Group",
    valueUSD: rng.amount(1_200_000, 480_000_000),
  };
}

export function getLineage(figureId: string): Lineage {
  const figure = figureById[figureId] ?? synthFigure(figureId);
  const rng = makeRng(
    0x20c8 + figureId.split("").reduce((s, c) => s + c.charCodeAt(0), 0)
  );

  const nodes: LineageNode[] = [];
  const edges: LineageEdge[] = [];

  // Level 0 — disclosed note
  const discId = `${figure.id}-DISC`;
  nodes.push({
    id: discId,
    kind: "disclosure",
    level: 0,
    title: `${figure.note} — ${figure.label}`,
    subtitle: `${figure.standard} · Statutory disclosure`,
    valueUSD: figure.valueUSD,
    ref: `DISC·${figure.note.replace(/\s/g, "")}`,
    route: "/disclosures",
    details: [
      { label: "Statement", value: figure.statement },
      { label: "Standard", value: figure.standard },
      { label: "Disclosed value", value: `USD ${compactNumber(figure.valueUSD)}` },
      { label: "Framework", value: "IFRS · Group" },
    ],
  });

  // Level 1 — consolidated figure
  const consId = `${figure.id}-CONS`;
  nodes.push({
    id: consId,
    kind: "consolidated",
    level: 1,
    title: `Consolidated ${figure.account}`,
    subtitle: "Post-elimination · IAS 21 translated",
    valueUSD: figure.valueUSD,
    ref: `CN-01·CONSOL·${figure.account.split(" ")[0]}`,
    route: "/consolidation",
    details: [
      { label: "Prepared by", value: "CN-01 Keystone" },
      { label: "Account", value: figure.account },
      { label: "Eliminations applied", value: "Yes" },
      { label: "Translation", value: "Closing rate (IAS 21)" },
    ],
  });
  edges.push({ from: discId, to: consId });

  // Level 2 — entity journals (3 contributing entities)
  const segEntities = ENTITIES.filter((e) =>
    figure.segment === "Group" ? true : e.segment === figure.segment
  );
  const picks: typeof ENTITIES = [];
  const used = new Set<number>();
  while (picks.length < 3) {
    const i = rng.int(0, segEntities.length - 1);
    if (!used.has(i)) {
      used.add(i);
      picks.push(segEntities[i]);
    }
  }

  const acctNo = figure.account.split(" ")[0];
  picks.forEach((e, idx) => {
    const seg = e.segment;
    const jeSeq = String(rng.int(100, 99999)).padStart(5, "0");
    const jeId = `JE-2026-06-${seg}-${jeSeq}`;
    const fx = FUNCTIONAL_TO_USD[e.functionalCcy];
    // Representative single-entity posting (not the full population that
    // aggregates to the group figure).
    const usd = rng.amount(900_000, 64_000_000);
    const jnId = `${figure.id}-JE${idx}`;
    nodes.push({
      id: jnId,
      kind: "journal",
      level: 2,
      title: jeId,
      subtitle: `${e.id} · ${figure.account}`,
      valueUSD: usd,
      ref: jeId,
      route: "/journals",
      details: [
        { label: "Entity", value: e.id },
        { label: "Functional", value: `${e.functionalCcy} ${compactNumber(usd / fx)}` },
        { label: "USD", value: `USD ${compactNumber(usd)}` },
        { label: "Posted by", value: idx === 0 ? "JE-04 Scribe" : "Manual" },
        { label: "Source system", value: e.erpInstance },
      ],
    });
    edges.push({ from: consId, to: jnId });

    // Level 3 — source documents (1-2 per journal)
    const nSrc = rng.int(1, 2);
    for (let s = 0; s < nSrc; s++) {
      const sk = SOURCE_KINDS[rng.int(0, SOURCE_KINDS.length - 1)];
      const srcId = `${jnId}-SRC${s}`;
      const docNo = `${sk.p}-${rng.int(100000, 999999)}`;
      nodes.push({
        id: srcId,
        kind: "source",
        level: 3,
        title: sk.t,
        subtitle: docNo,
        ref: `${e.erpInstance}·${docNo}`,
        details: [
          { label: "Document", value: sk.t },
          { label: "Reference", value: docNo },
          { label: "System", value: e.erpInstance },
          { label: "Entity", value: e.id },
          { label: "Account", value: acctNo },
        ],
      });
      edges.push({ from: jnId, to: srcId });
    }
  });

  return { figure, nodes, edges };
}
