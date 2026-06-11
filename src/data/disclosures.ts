import type { DisclosureItem, DisclosureStatus } from "@/types";
import { DISCLOSURE_TITLES, TIME_LABELS, DAY_LABELS } from "@/data/pools";
import { PEOPLE } from "@/data/people";
import { makeRng } from "@/data/rng";

const rng = makeRng(0xd15c);

const COUNT = 140;

const owners = PEOPLE.filter(
  (p) =>
    p.role === "Financial Reporting Manager" || p.role === "Tax Director"
);

const STATUS_WEIGHTS: { s: DisclosureStatus; w: number }[] = [
  { s: "approved", w: 0.3 },
  { s: "tagged", w: 0.22 },
  { s: "in-review", w: 0.24 },
  { s: "drafted", w: 0.16 },
  { s: "not-started", w: 0.08 },
];

function pickStatus(): DisclosureStatus {
  let r = rng.next();
  for (const { s, w } of STATUS_WEIGHTS) {
    if (r < w) return s;
    r -= w;
  }
  return "drafted";
}

function buildDisclosures(): DisclosureItem[] {
  const out: DisclosureItem[] = [];
  for (let i = 0; i < COUNT; i++) {
    const def = rng.pick(DISCLOSURE_TITLES);
    const status = pickStatus();
    const agentDriven = status !== "not-started" && rng.chance(0.7);
    const confidence = agentDriven ? rng.range(0.78, 0.96) : undefined;

    out.push({
      id: `DISC-FY26-${String(i + 1).padStart(3, "0")}`,
      title: def.title,
      standard: def.std,
      framework: def.fw,
      status,
      agentId: agentDriven ? (def.fw === "IFRS" ? "DX-01" : "DX-01") : undefined,
      confidence,
      owner: rng.pick(owners).id,
      tags:
        status === "tagged" || status === "approved"
          ? rng.int(8, 64)
          : status === "in-review"
          ? rng.int(2, 24)
          : 0,
      updatedLabel: `${rng.pick(DAY_LABELS)} ${rng.pick(TIME_LABELS)}`,
      sourceRef: `TAXO·${def.std.replace(/\s/g, "")}·${rng.int(100, 999)}`,
    });
  }
  return out;
}

export const DISCLOSURES = buildDisclosures();

export const DISCLOSURE_STATS = {
  total: DISCLOSURES.length,
  approved: DISCLOSURES.filter((d) => d.status === "approved").length,
  inReview: DISCLOSURES.filter((d) => d.status === "in-review").length,
  drafted: DISCLOSURES.filter((d) => d.status === "drafted").length,
};
