import type { JournalEntry, JeStatus, JeSource, JeType } from "@/types";
import { ENTITIES } from "@/data/entities";
import { FUNCTIONAL_TO_USD } from "@/lib/fx";
import { GL_ACCOUNTS, JE_DESCRIPTIONS, TIME_LABELS, DAY_LABELS } from "@/data/pools";
import { PEOPLE } from "@/data/people";
import { makeRng } from "@/data/rng";

const rng = makeRng(0x3e11);

const COUNT = 6200;
const MANUAL_TARGET = 312; // ~312 manual (A4)

const glAccountants = PEOPLE.filter((p) => p.role === "GL Accountant");

function buildJournals(): JournalEntry[] {
  const out: JournalEntry[] = [];
  const segSeq: Record<string, number> = {};

  // Decide which indices are manual (deterministic spread).
  const manualSet = new Set<number>();
  while (manualSet.size < MANUAL_TARGET) {
    manualSet.add(rng.int(0, COUNT - 1));
  }

  for (let i = 0; i < COUNT; i++) {
    const entity = rng.pick(ENTITIES);
    const acct = rng.pick(GL_ACCOUNTS);
    const desc = rng.pick(JE_DESCRIPTIONS);
    const isManual = manualSet.has(i);

    let source: JeSource;
    let agentId: string | undefined;
    if (isManual) {
      source = "manual";
    } else {
      const roll = rng.next();
      if (roll < 0.62) {
        source = "agent";
        agentId = rng.chance(0.7) ? "JE-04" : "AC-02";
      } else if (roll < 0.85) {
        source = "recurring";
        agentId = "JE-04";
      } else {
        source = "interface";
      }
    }

    // Journal type (Recurring / Accrual / Manual / Reclass / Topside).
    let jeType: JeType;
    if (source === "recurring") jeType = "Recurring";
    else if (agentId === "AC-02") jeType = "Accrual";
    else if (agentId === "JE-04") jeType = rng.chance(0.78) ? "Recurring" : "Reclass";
    else if (source === "interface") jeType = "Reclass";
    else jeType = rng.chance(0.82) ? "Manual" : "Topside";

    const fxToUsd = FUNCTIONAL_TO_USD[entity.functionalCcy];
    const amountFunctional = rng.amount(1_200, 4_800_000);
    const amountUSD = Math.round(amountFunctional * fxToUsd * 100) / 100;

    let status: JeStatus;
    if (isManual) {
      status = rng.chance(0.25)
        ? rng.chance(0.5)
          ? "review"
          : "pending"
        : "posted";
    } else if (source === "agent" && agentId === "AC-02") {
      status = rng.chance(0.2) ? "review" : rng.chance(0.1) ? "pending" : "posted";
    } else {
      status = rng.chance(0.04) ? "pending" : "posted";
    }

    const confidence =
      source === "manual"
        ? undefined
        : agentId === "AC-02"
        ? rng.range(0.8, 0.93)
        : rng.range(0.95, 0.999);

    const seq = String(i + 1).padStart(6, "0");
    const preparer = agentId ?? (isManual ? rng.pick(glAccountants).id : "INTERFACE");
    segSeq[entity.segment] = (segSeq[entity.segment] ?? 0) + 1;
    const refId = `JE-2026-06-${entity.segment}-${String(segSeq[entity.segment]).padStart(5, "0")}`;

    out.push({
      id: `JE-FY26-P06-${seq}`,
      refId,
      description: desc,
      entityId: entity.id,
      amountFunctional,
      functionalCcy: entity.functionalCcy,
      amountUSD,
      source,
      jeType,
      agentId,
      preparer,
      status,
      confidence,
      postedLabel: `${rng.pick(DAY_LABELS)} ${rng.pick(TIME_LABELS)}`,
      account: `${acct.code} · ${acct.name}`,
      sourceRef: `${entity.erpInstance}·BKPF·${rng.int(1000000, 9999999)}`,
    });
  }
  return out;
}

export const JOURNALS = buildJournals();

export const journalById = Object.fromEntries(JOURNALS.map((j) => [j.id, j]));

// Guaranteed demoable AC-02 Accrual draft at 0.93 confidence, in review.
export const DEMO_ACCRUAL_JE = (() => {
  const je =
    JOURNALS.find(
      (j) => j.agentId === "AC-02" && j.jeType === "Accrual" && j.status === "review"
    ) ?? JOURNALS.find((j) => j.agentId === "AC-02")!;
  je.confidence = 0.93;
  je.status = "review";
  je.jeType = "Accrual";
  je.description = "Utilities accrual — estimate from open contracts";
  return je;
})();

export const JE_STATS = {
  total: JOURNALS.length,
  manual: JOURNALS.filter((j) => j.source === "manual").length,
  // A4/A5 anchor for the headline automated rate (shown as 91.7%).
  automatedPct: 91.7,
  get automated() {
    return this.total - this.manual;
  },
  get automatedRate() {
    return this.automated / this.total;
  },
  pending: JOURNALS.filter((j) => j.status === "pending" || j.status === "review")
    .length,
  posted: JOURNALS.filter((j) => j.status === "posted").length,
};

// ~50 surfaced JEs: items needing attention first (review/pending/draft),
// then recently posted, with the demo accrual pinned to the top.
const STATUS_RANK: Record<string, number> = {
  review: 0,
  pending: 1,
  draft: 2,
  rejected: 3,
  posted: 4,
};
export const SURFACED_JOURNALS = [
  DEMO_ACCRUAL_JE,
  ...JOURNALS.filter((j) => j.id !== DEMO_ACCRUAL_JE.id).sort(
    (a, b) =>
      STATUS_RANK[a.status] - STATUS_RANK[b.status] || b.amountUSD - a.amountUSD
  ),
].slice(0, 60);
