import type { Reconciliation, ReconStatus } from "@/types";
import { ENTITIES } from "@/data/entities";
import { GL_ACCOUNTS, TIME_LABELS, DAY_LABELS } from "@/data/pools";
import { PEOPLE } from "@/data/people";
import { makeRng } from "@/data/rng";

const rng = makeRng(0x5ec0);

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
    out.push({
      id: `REC-FY26-P06-${seq}`,
      account: `${acct.code} · ${acct.name}`,
      accountType: acct.type,
      entityId: entity.id,
      glBalanceUSD: gl,
      subledgerBalanceUSD: subledger,
      varianceUSD: Math.round(variance * 100) / 100,
      status,
      agentId: isAgent ? "RX-01" : undefined,
      confidence: isAgent ? confidence : undefined,
      preparer: isAgent ? "RX-01" : rng.pick(glAccountants).id,
      reviewer:
        status === "auto-certified" ? undefined : rng.pick(reviewers).id,
      agedItems:
        status === "exception" || status === "escalated"
          ? rng.int(1, 9)
          : rng.int(0, 2),
      updatedLabel: `${rng.pick(DAY_LABELS)} ${rng.pick(TIME_LABELS)}`,
      sourceRef: `${entity.erpInstance}·FBL3N·${rng.int(100000, 999999)}`,
    });
  }
  return out;
}

export const RECONCILIATIONS = buildReconciliations();

export const RECON_STATS = {
  total: RECONCILIATIONS.length,
  autoCertified: RECONCILIATIONS.filter((r) => r.status === "auto-certified")
    .length,
  exceptions: RECONCILIATIONS.filter(
    (r) => r.status === "exception" || r.status === "escalated"
  ).length,
  pendingReview: RECONCILIATIONS.filter((r) => r.status === "pending-review")
    .length,
  get autoCertRate() {
    return this.autoCertified / this.total;
  },
};
