import type { IntercompanyPair, IcStatus, IcBreakReason } from "@/types";
import { ENTITIES } from "@/data/entities";
import { IC_CATEGORIES, TIME_LABELS, DAY_LABELS } from "@/data/pools";
import { PEOPLE } from "@/data/people";
import { makeRng } from "@/data/rng";

const rng = makeRng(0x1c09);

const COUNT = 640;
const MISMATCH_TARGET = 0.123; // 12.3% mismatch (A4)

const icOwners = PEOPLE.filter((p) => p.role === "Intercompany");

const BREAK_REASONS: IcBreakReason[] = [
  "Rate",
  "Date",
  "Account",
  "Missing entry",
];

function statusFor(i: number): IcStatus {
  const r = i / COUNT;
  if (r < MISMATCH_TARGET) return "mismatch";
  if (r < MISMATCH_TARGET + 0.05) return "disputed";
  if (r < MISMATCH_TARGET + 0.12) return "in-transit";
  return "matched";
}

function buildPairs(): IntercompanyPair[] {
  const out: IntercompanyPair[] = [];
  const order = Array.from({ length: COUNT }, (_, i) => i);
  for (let k = order.length - 1; k > 0; k--) {
    const j = rng.int(0, k);
    [order[k], order[j]] = [order[j], order[k]];
  }

  for (let i = 0; i < COUNT; i++) {
    let from = rng.pick(ENTITIES);
    let to = rng.pick(ENTITIES);
    let guard = 0;
    while (to.id === from.id && guard++ < 5) to = rng.pick(ENTITIES);

    const status = statusFor(order[i]);
    const category = rng.pick(IC_CATEGORIES);
    const amountFrom = rng.amount(75_000, 92_000_000);

    let difference = 0;
    if (status === "mismatch" || status === "disputed") {
      difference = rng.amount(1_500, 1_400_000);
    } else if (status === "in-transit") {
      difference = rng.amount(500, 240_000);
    }
    const amountTo = amountFrom - difference;

    // IC-03 Matchbook triages every pair and proposes a resolution.
    const isAgent = true;
    const confidence =
      status === "matched"
        ? rng.range(0.93, 0.999)
        : status === "in-transit"
        ? rng.range(0.82, 0.94)
        : rng.range(0.46, 0.8);

    // Break cause for mismatched / disputed pairs.
    const breakReason: IcBreakReason | undefined =
      status === "mismatch" || status === "disputed"
        ? BREAK_REASONS[rng.int(0, BREAK_REASONS.length - 1)]
        : undefined;

    const seq = String(i + 1).padStart(4, "0");
    out.push({
      id: `IC-FY26-P06-${seq}`,
      fromEntityId: from.id,
      toEntityId: to.id,
      category,
      amountFromUSD: amountFrom,
      amountToUSD: amountTo,
      differenceUSD: Math.round(difference * 100) / 100,
      status,
      breakReason,
      agentId: isAgent ? "IC-03" : undefined,
      confidence: isAgent ? confidence : undefined,
      ageDays:
        status === "matched" ? rng.int(0, 3) : rng.int(2, 27),
      owner: rng.pick(icOwners).id,
      updatedLabel: `${rng.pick(DAY_LABELS)} ${rng.pick(TIME_LABELS)}`,
      sourceRef: `IC-LEDGER·${rng.int(100000, 999999)}`,
    });
  }
  return out;
}

export const IC_PAIRS = buildPairs();

export const IC_STATS = {
  total: IC_PAIRS.length,
  mismatches: IC_PAIRS.filter(
    (p) => p.status === "mismatch" || p.status === "disputed"
  ).length,
  matched: IC_PAIRS.filter((p) => p.status === "matched").length,
  get mismatchRate() {
    return (
      IC_PAIRS.filter((p) => p.status === "mismatch").length / this.total
    );
  },
};
