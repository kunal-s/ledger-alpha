import type { Reconciliation, ReconStatus, ReconRiskTier } from "@/types";
import { ENTITIES } from "@/data/entities";
import { GL_ACCOUNTS, TIME_LABELS, DAY_LABELS } from "@/data/pools";
import { PEOPLE } from "@/data/people";
import { makeRng } from "@/data/rng";

const rng = makeRng(0x5ec0);

function riskFor(status: ReconStatus, variance: number): ReconRiskTier {
  if (status === "exception" || status === "escalated") return "High";
  if (status === "pending-review")
    return Math.abs(variance) > 6000 ? "High" : "Medium";
  if (status === "certified") return Math.abs(variance) > 50 ? "Medium" : "Low";
  return "Low";
}

const COUNT = 1850;
const AUTO_CERT_TARGET = 0.734; // 73.4% (A4)

const glAccountants = PEOPLE.filter((p) => p.role === "GL Accountant");
const reviewers = PEOPLE.filter(
  (p) => p.role === "Financial Reporting Manager" || p.role === "Consolidation"
);

function statusFor(i: number): ReconStatus {
  const r = i / COUNT;
  // First 73.4% auto-certified, then a realistic tail.
  if (r < AUTO_CERT_TARGET) return "auto-certified";
  if (r < AUTO_CERT_TARGET + 0.06) return "certified";
  if (r < AUTO_CERT_TARGET + 0.18) return "pending-review";
  if (r < AUTO_CERT_TARGET + 0.235) return "escalated";
  return "exception";
}

function buildReconciliations(): Reconciliation[] {
  const out: Reconciliation[] = [];
  const refSeen = new Map<string, number>();
  // shuffle status assignment deterministically
  const order = Array.from({ length: COUNT }, (_, i) => i);
  for (let k = order.length - 1; k > 0; k--) {
    const j = rng.int(0, k);
    [order[k], order[j]] = [order[j], order[k]];
  }

  for (let i = 0; i < COUNT; i++) {
    const entity = rng.pick(ENTITIES);
    const acct = rng.pick(GL_ACCOUNTS);
    const status = statusFor(order[i]);

    const gl = rng.amount(40_000, 18_000_000);
    let variance = 0;
    if (status === "exception" || status === "escalated") {
      variance = rng.amount(2_500, 480_000) * (rng.chance(0.5) ? 1 : -1);
    } else if (status === "pending-review") {
      variance = rng.amount(40, 9_500) * (rng.chance(0.5) ? 1 : -1);
    } else {
      variance = rng.chance(0.12)
        ? rng.amount(1, 220) * (rng.chance(0.5) ? 1 : -1)
        : 0;
    }
    const subledger = gl - variance;

    const isAgent =
      status === "auto-certified" ||
      (status === "certified" && rng.chance(0.6)) ||
      (status === "pending-review" && rng.chance(0.5));

    const confidence =
      status === "auto-certified"
        ? rng.range(0.94, 0.999)
        : status === "certified"
        ? rng.range(0.9, 0.98)
        : status === "pending-review"
        ? rng.range(0.74, 0.9)
        : rng.range(0.41, 0.73);

    const seq = String(i + 1).padStart(5, "0");
    const riskTier = riskFor(status, variance);
    const agedItems =
      status === "exception" || status === "escalated"
        ? rng.int(1, 9)
        : status === "pending-review"
        ? rng.int(0, 4)
        : rng.int(0, 2);
    const oldestItemDays =
      status === "exception" || status === "escalated"
        ? rng.int(8, 124)
        : status === "pending-review"
        ? rng.int(1, 46)
        : agedItems > 0
        ? rng.int(1, 22)
        : 0;

    // Human-facing ref: REC-<6-digit account>-<entity>, de-duplicated.
    const code6 = `${acct.code}00`;
    const baseRef = `REC-${code6}-${entity.id}`;
    const n = (refSeen.get(baseRef) ?? 0) + 1;
    refSeen.set(baseRef, n);
    const refId = n === 1 ? baseRef : `${baseRef}-${n}`;

    out.push({
      id: `REC-FY26-P06-${seq}`,
      refId,
      account: `${acct.code} · ${acct.name}`,
      accountCode: acct.code,
      accountType: acct.type,
      entityId: entity.id,
      glBalanceUSD: gl,
      subledgerBalanceUSD: subledger,
      varianceUSD: Math.round(variance * 100) / 100,
      status,
      riskTier,
      oldestItemDays,
      agentId: isAgent ? "RX-01" : undefined,
      confidence: isAgent ? confidence : undefined,
      preparer: isAgent ? "RX-01" : rng.pick(glAccountants).id,
      reviewer:
        status === "auto-certified" ? undefined : rng.pick(reviewers).id,
      agedItems,
      updatedLabel: `${rng.pick(DAY_LABELS)} ${rng.pick(TIME_LABELS)}`,
      sourceRef: `${entity.erpInstance}·FBL3N·${rng.int(100000, 999999)}`,
    });
  }
  return out;
}

export const RECONCILIATIONS = buildReconciliations();

export const reconById = Object.fromEntries(
  RECONCILIATIONS.map((r) => [r.id, r])
);

const tierCount = (t: string) =>
  RECONCILIATIONS.filter((r) => r.riskTier === t).length;

export const RECON_STATS = {
  total: RECONCILIATIONS.length,
  autoCertified: RECONCILIATIONS.filter((r) => r.status === "auto-certified")
    .length,
  exceptions: RECONCILIATIONS.filter(
    (r) => r.status === "exception" || r.status === "escalated"
  ).length,
  pendingReview: RECONCILIATIONS.filter((r) => r.status === "pending-review")
    .length,
  escalated: RECONCILIATIONS.filter((r) => r.status === "escalated").length,
  low: tierCount("Low"),
  medium: tierCount("Medium"),
  high: tierCount("High"),
  get autoCertRate() {
    return this.autoCertified / this.total;
  },
};

// ~40 recons surfaced on the dashboard: every actionable item first
// (exceptions, escalations, pending review), then filled with recently
// auto-certified accounts so the mix is visible.
const RISK_RANK = { High: 0, Medium: 1, Low: 2 } as const;
const actionable = RECONCILIATIONS.filter(
  (r) => r.status !== "auto-certified"
).sort(
  (a, b) =>
    RISK_RANK[a.riskTier] - RISK_RANK[b.riskTier] ||
    Math.abs(b.varianceUSD) - Math.abs(a.varianceUSD)
);
const autoCert = RECONCILIATIONS.filter(
  (r) => r.status === "auto-certified"
).slice(0, 12);

export const SURFACED_RECONS = [...actionable.slice(0, 28), ...autoCert].slice(
  0,
  40
);

// A guaranteed demoable High-tier escalated exception (first escalated row).
export const DEMO_HIGH_RECON =
  RECONCILIATIONS.find((r) => r.status === "escalated") ??
  RECONCILIATIONS.find((r) => r.riskTier === "High")!;
