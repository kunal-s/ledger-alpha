// Journal entry detail — balanced draft lines, evidence set and four-eyes
// approval. Deterministic per JE id.
import type { JournalEntry } from "@/types";
import { journalById } from "@/data/journals";
import { entitiesById } from "@/data/entities";
import { PEOPLE } from "@/data/people";
import { compactNumber } from "@/lib/format";
import { makeRng } from "@/data/rng";

export interface JeLine {
  account: string;
  description: string;
  debit: number;
  credit: number;
}

export interface JeEvidence {
  kind: "policy" | "source" | "comparator";
  label: string;
  ref: string;
  detail: string;
}

export interface JeApproval {
  required: boolean;
  approverId: string;
  thresholdUSD: number;
  aboveThreshold: boolean;
}

export interface JournalDetail {
  je: JournalEntry;
  lines: JeLine[];
  evidence: JeEvidence[];
  approval: JeApproval;
  priorPeriodUSD: number;
  deltaPct: number;
}

const APPROVAL_THRESHOLD = 250_000;

const POLICY: Record<string, { ref: string; detail: string }> = {
  Accrual: {
    ref: "GAP-09 Accruals & Estimates",
    detail:
      "Estimate-based accrual: supported by open POs / contracts and historical run-rate; reversing entry scheduled next period.",
  },
  Recurring: {
    ref: "GAP-11 Journal Entry Controls",
    detail: "Template-driven recurring entry; balanced and within prior-period tolerance.",
  },
  Reclass: {
    ref: "GAP-11 Journal Entry Controls",
    detail: "Reclassification between permitted account combinations; net P&L impact nil.",
  },
  Manual: {
    ref: "GAP-11 Journal Entry Controls",
    detail: "Manual entry with attached supporting workpaper and preparer rationale.",
  },
  Topside: {
    ref: "GAP-20 Consolidation",
    detail: "Top-side consolidation adjustment posted at group; requires controller approval.",
  },
};

const COUNTER_ACCOUNT: Record<string, string> = {
  Accrual: "2110 · Accrued Liabilities",
  Recurring: "1510 · Accumulated Depreciation",
  Reclass: "1910 · Suspense — Clearing",
  Manual: "2010 · Trade Payables",
  Topside: "3010 · Consolidation Adjustment",
};

const SOURCE_DOC: Record<string, string> = {
  Accrual: "Open PO / service contract",
  Recurring: "Recurring template definition",
  Reclass: "Reclassification request",
  Manual: "Supporting workpaper",
  Topside: "Group adjustment memo",
};

export function getJournalDetail(id: string): JournalDetail | undefined {
  const je = journalById[id];
  if (!je) return undefined;
  const entity = entitiesById[je.entityId];
  const rng = makeRng(
    0xf000 + id.split("").reduce((s, c) => s + c.charCodeAt(0), 0)
  );

  const amt = je.amountFunctional;
  const counter = COUNTER_ACCOUNT[je.jeType] ?? "2010 · Trade Payables";

  // Balanced draft lines — debit the journal account, credit the counter.
  let lines: JeLine[];
  if (rng.chance(0.4)) {
    // 3-line split (e.g. with tax)
    const taxable = Math.round(amt * rng.range(0.82, 0.94) * 100) / 100;
    const tax = Math.round((amt - taxable) * 100) / 100;
    lines = [
      { account: je.account, description: je.description, debit: taxable, credit: 0 },
      { account: "2210 · VAT / GST", description: "Input tax", debit: tax, credit: 0 },
      { account: counter, description: "Counter posting", debit: 0, credit: amt },
    ];
  } else {
    lines = [
      { account: je.account, description: je.description, debit: amt, credit: 0 },
      { account: counter, description: "Counter posting", debit: 0, credit: amt },
    ];
  }

  const priorPeriodUSD = je.amountUSD * rng.range(0.88, 1.12);
  const deltaPct = ((je.amountUSD - priorPeriodUSD) / priorPeriodUSD) * 100;

  const pol = POLICY[je.jeType] ?? POLICY.Manual;
  const evidence: JeEvidence[] = [
    {
      kind: "policy",
      label: "Policy reference",
      ref: pol.ref,
      detail: pol.detail,
    },
    {
      kind: "source",
      label: "Source document",
      ref: je.sourceRef,
      detail: `${SOURCE_DOC[je.jeType] ?? "Supporting document"} from ${entity?.erp ?? "ERP"} ${entity?.erpInstance ?? ""}.`,
    },
    {
      kind: "comparator",
      label: "Prior-period comparator",
      ref: `P05 · ${je.entityId}`,
      detail: `P05 value USD ${compactNumber(priorPeriodUSD)} (Δ ${deltaPct >= 0 ? "+" : ""}${deltaPct.toFixed(1)}%).`,
    },
  ];

  const reviewers = PEOPLE.filter(
    (p) => p.role === "Financial Reporting Manager" || p.role === "GL Accountant"
  );
  const approval: JeApproval = {
    required: je.status === "review" || je.status === "pending" || je.status === "draft",
    approverId: reviewers[rng.int(0, reviewers.length - 1)].id,
    thresholdUSD: APPROVAL_THRESHOLD,
    aboveThreshold: je.amountUSD >= APPROVAL_THRESHOLD,
  };

  return { je, lines, evidence, approval, priorPeriodUSD, deltaPct };
}
