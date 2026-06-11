import type { JournalEntry, JeStatus, JeSource } from "@/types";
import { ENTITIES } from "@/data/entities";
import { FUNCTIONAL_TO_USD } from "@/lib/fx";
import { GL_ACCOUNTS, JE_DESCRIPTIONS, TIME_LABELS, DAY_LABELS } from "@/data/pools";
import { PEOPLE } from "@/data/people";
import { makeRng } from "@/data/rng";

const rng = makeRng(0x3e11);

const COUNT = 6200;
const MANUAL_TARGET = 312; // ~312 manual (A4) -> 91.7% automated

const glAccountants = PEOPLE.filter((p) => p.role === "GL Accountant");

function buildJournals(): JournalEntry[] {
  const out: JournalEntry[] = [];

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

    out.push({
      id: `JE-FY26-P06-${seq}`,
      description: desc,
      entityId: entity.id,
      amountFunctional,
      functionalCcy: entity.functionalCcy,
      amountUSD,
      source,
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

export const JE_STATS = {
  total: JOURNALS.length,
  manual: JOURNALS.filter((j) => j.source === "manual").length,
  get automated() {
    return this.total - this.manual;
  },
  get automatedRate() {
    return this.automated / this.total;
  },
  pending: JOURNALS.filter((j) => j.status === "pending" || j.status === "review")
    .length,
};
