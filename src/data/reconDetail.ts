// Reconciliation detail — matched vs reconciling items, ageing, RX-01
// rationale and four-eyes escalation. Deterministic per recon id.
import type { Reconciliation } from "@/types";
import { reconById } from "@/data/reconciliations";
import { entitiesById } from "@/data/entities";
import { PEOPLE } from "@/data/people";
import { TIME_LABELS } from "@/data/pools";
import { makeRng } from "@/data/rng";

export interface ReconLineItem {
  ref: string;
  description: string;
  amountUSD: number;
  dateLabel: string;
  source: string;
  ageDays?: number;
  kind?: "timing" | "unexplained" | "error" | "fx";
}

export interface AgeingBucket {
  label: string;
  count: number;
  amountUSD: number;
}

export interface RationaleStep {
  key: string;
  label: string;
  title: string;
  body: string;
  meta?: string;
}

export interface Escalation {
  toId: string;
  role: string;
  sinceLabel: string;
  fourEyes: boolean;
}

export interface ReconDetail {
  recon: Reconciliation;
  totalItems: number;
  matchedCount: number;
  matchRate: number;
  matchedItems: ReconLineItem[];
  reconcilingItems: ReconLineItem[];
  ageing: AgeingBucket[];
  rationale: RationaleStep[];
  escalation?: Escalation;
}

const MATCHED_DESC: Record<string, string[]> = {
  Bank: [
    "Customer receipt",
    "Supplier payment (BACS)",
    "Standing order",
    "Bank charge",
    "FX settlement",
    "Direct debit",
    "Wire transfer in",
  ],
  GL: [
    "Sales invoice",
    "Credit note",
    "Vendor invoice",
    "Accrual posting",
    "Depreciation run",
    "Reclass journal",
    "Payroll posting",
  ],
  Intercompany: [
    "IC services recharge",
    "IC interest accrual",
    "IC goods transfer",
    "IC settlement",
    "Treasury sweep",
  ],
  Suspense: [
    "GR/IR clearing",
    "Unallocated cash",
    "Tax clearing",
    "Payment clearing",
  ],
};

const RECONCILING_DESC: Record<NonNullable<ReconLineItem["kind"]>, string[]> = {
  timing: ["Deposit in transit", "Outstanding payment", "Unpresented cheque"],
  unexplained: ["Unidentified difference", "Unmatched ledger entry"],
  error: ["Duplicate posting", "Wrong cost center", "Transposed amount"],
  fx: ["FX revaluation timing", "Rate-table difference"],
};

export function getReconDetail(id: string): ReconDetail | undefined {
  const recon = reconById[id];
  if (!recon) return undefined;

  const entity = entitiesById[recon.entityId];
  const seed =
    0x9000 + id.split("").reduce((s, c) => s + c.charCodeAt(0), 0);
  const rng = makeRng(seed);

  const descPool = MATCHED_DESC[recon.accountType] ?? MATCHED_DESC.GL;

  const totalItems = rng.int(48, 340);
  const variance = recon.varianceUSD;
  const hasVariance = Math.abs(variance) >= 1;

  // Reconciling (open) items — only when there's a residual variance.
  const reconcilingItems: ReconLineItem[] = [];
  if (hasVariance) {
    const isException =
      recon.status === "exception" || recon.status === "escalated";
    const n = isException ? rng.int(2, 5) : rng.int(1, 2);
    let remaining = variance;
    for (let i = 0; i < n; i++) {
      const last = i === n - 1;
      const share = last
        ? remaining
        : Math.round(remaining * rng.range(0.3, 0.6) * 100) / 100;
      remaining = Math.round((remaining - share) * 100) / 100;
      const kinds: NonNullable<ReconLineItem["kind"]>[] = isException
        ? ["unexplained", "error", "timing", "fx"]
        : ["timing", "fx"];
      const kind = kinds[rng.int(0, kinds.length - 1)];
      const age =
        i === 0
          ? recon.oldestItemDays
          : rng.int(1, Math.max(2, recon.oldestItemDays));
      reconcilingItems.push({
        ref: `LN-${rng.int(100000, 999999)}`,
        description:
          RECONCILING_DESC[kind][rng.int(0, RECONCILING_DESC[kind].length - 1)],
        amountUSD: share,
        dateLabel: `${rng.int(1, 28)} ${rng.pick(["Apr", "May", "Jun"])}`,
        source: recon.sourceRef,
        ageDays: age,
        kind,
      });
    }
  }

  const matchedCount = totalItems - reconcilingItems.length;
  const matchRate = matchedCount / totalItems;

  // Representative matched items (top slice).
  const matchedItems: ReconLineItem[] = Array.from(
    { length: Math.min(8, matchedCount) },
    () => ({
      ref: `LN-${rng.int(100000, 999999)}`,
      description: descPool[rng.int(0, descPool.length - 1)],
      amountUSD: rng.amount(420, 1_900_000),
      dateLabel: `${rng.int(1, 28)} ${rng.pick(["May", "Jun"])}`,
      source: `${entity?.erpInstance ?? "S4P-GBL"}·${rng.int(100000, 999999)}`,
    })
  );

  // Ageing breakdown of reconciling items.
  const buckets: AgeingBucket[] = [
    { label: "Current", count: 0, amountUSD: 0 },
    { label: "1–30d", count: 0, amountUSD: 0 },
    { label: "31–60d", count: 0, amountUSD: 0 },
    { label: "61–90d", count: 0, amountUSD: 0 },
    { label: "90d+", count: 0, amountUSD: 0 },
  ];
  const bucketFor = (age: number) =>
    age <= 0 ? 0 : age <= 30 ? 1 : age <= 60 ? 2 : age <= 90 ? 3 : 4;
  for (const it of reconcilingItems) {
    const b = buckets[bucketFor(it.ageDays ?? 0)];
    b.count += 1;
    b.amountUSD += Math.abs(it.amountUSD);
  }

  // RX-01 match rationale.
  const recommend =
    recon.status === "exception" || recon.status === "escalated"
      ? "escalate"
      : recon.status === "pending-review"
      ? "route for review"
      : "auto-certify";
  const rationale: RationaleStep[] = [
    {
      key: "ingest",
      label: "Ingested",
      title: `Loaded GL balance and ${totalItems} sub-ledger items`,
      body: `Pulled the GL balance for ${recon.account} on ${recon.entityId} and ${totalItems} sub-ledger transactions from ${entity?.erpInstance ?? "source"}.`,
      meta: recon.sourceRef,
    },
    {
      key: "match",
      title: `Auto-matched ${matchedCount} of ${totalItems} items`,
      label: "Matched",
      body: `Matched on amount, value date and reference within tolerance (±USD 250 / 0.1%). ${(matchRate * 100).toFixed(1)}% matched without human input.`,
      meta: "GAP-04 · auto-match",
    },
    {
      key: "residual",
      title: hasVariance
        ? `Residual variance USD ${Math.abs(variance).toLocaleString("en-US", { maximumFractionDigits: 0 })} across ${reconcilingItems.length} item(s)`
        : "No residual variance — fully tied out",
      label: "Residual",
      body: hasVariance
        ? `Remaining difference attributed to ${reconcilingItems.map((r) => r.kind).filter((v, i, a) => a.indexOf(v) === i).join(", ")} items; oldest aged ${recon.oldestItemDays}d.`
        : "GL and sub-ledger agree within tolerance with no aged reconciling items.",
    },
    {
      key: "recommend",
      title:
        recommend === "auto-certify"
          ? "Recommendation: auto-certify"
          : recommend === "escalate"
          ? "Recommendation: escalate to GL Accountant"
          : "Recommendation: route for human review",
      label: "Decision",
      body:
        recommend === "auto-certify"
          ? "Policy satisfied and confidence above threshold — certified autonomously with evidence package."
          : recommend === "escalate"
          ? "Aged unexplained variance above tolerance for this risk tier — four-eyes review required before certification."
          : "Variance near tolerance edge — preparer confirmation requested.",
      meta: recon.confidence ? `${(recon.confidence * 100).toFixed(1)}% confidence` : undefined,
    },
  ];

  // Four-eyes escalation for High-tier items.
  let escalation: Escalation | undefined;
  if (recon.riskTier === "High") {
    const glAccountants = PEOPLE.filter((p) => p.role === "GL Accountant");
    const controller =
      glAccountants.find((p) => p.id === entity?.controller) ??
      glAccountants[rng.int(0, glAccountants.length - 1)];
    escalation = {
      toId: controller.id,
      role: "GL Accountant",
      sinceLabel: `Today ${TIME_LABELS[rng.int(0, 12)]}`,
      fourEyes: true,
    };
  }

  return {
    recon,
    totalItems,
    matchedCount,
    matchRate,
    matchedItems,
    reconcilingItems,
    ageing: buckets,
    rationale,
    escalation,
  };
}
