import type { AgentAction, AgentActionType, AgentActionOutcome } from "@/types";
import { AGENTS, AGENT_ACTIONS_TODAY_TOTAL } from "@/data/agents";
import { ENTITIES } from "@/data/entities";
import { TIME_LABELS, GL_ACCOUNTS, IC_CATEGORIES } from "@/data/pools";
import { PEOPLE } from "@/data/people";
import { makeRng } from "@/data/rng";

const rng = makeRng(0x9b3d);

const DOMAIN_TYPE: Record<string, AgentActionType> = {
  Reconciliation: "reconciliation",
  "Recurring JE": "journal",
  "IC matching": "ic-match",
  "FX translation": "fx-translation",
  "Accrual drafting": "accrual",
  "Variance narrative": "variance",
  "Consolidation prep": "consolidation",
  "Disclosure tagging": "disclosure",
  "Tax / Pillar Two": "tax",
};

function summaryFor(type: AgentActionType, entityId: string): string {
  const acct = rng.pick(GL_ACCOUNTS);
  switch (type) {
    case "reconciliation":
      return `Reconciled ${acct.code} ${acct.name} for ${entityId}`;
    case "journal":
      return `Posted recurring JE — ${acct.name} (${entityId})`;
    case "ic-match":
      return `Matched ${rng.pick(IC_CATEGORIES)} pair · ${entityId}`;
    case "fx-translation":
      return `Translated trial balance to USD — ${entityId}`;
    case "accrual":
      return `Drafted accrual estimate — ${acct.name} (${entityId})`;
    case "variance":
      return `Generated flux narrative — ${entityId} P06 vs P05`;
    case "consolidation":
      return `Staged elimination entry — ${entityId}`;
    case "disclosure":
      return `Tagged disclosure note — ${entityId}`;
    case "tax":
      return `Computed Pillar Two top-up draft — ${entityId}`;
  }
}

// We materialize a representative sample of today's actions (the full
// 3,284 are summarized in stats; the feed shows the most recent slice).
const SAMPLE = 280;

function buildActions(): AgentAction[] {
  const out: AgentAction[] = [];
  // Weight sampling by each agent's share of today's actions.
  const weighted: string[] = [];
  for (const a of AGENTS) {
    const share = Math.round((a.actionsToday / AGENT_ACTIONS_TODAY_TOTAL) * 100);
    for (let i = 0; i < share; i++) weighted.push(a.id);
  }

  const reviewers = PEOPLE.filter((p) => !p.external);

  for (let i = 0; i < SAMPLE; i++) {
    const agentId = rng.pick(weighted);
    const agent = AGENTS.find((a) => a.id === agentId)!;
    const type = DOMAIN_TYPE[agent.domain];
    const entity = rng.pick(ENTITIES);

    const confidence = Math.min(
      0.999,
      Math.max(0.4, agent.confidenceAvg + rng.range(-0.12, 0.04))
    );

    let outcome: AgentActionOutcome;
    if (confidence > 0.95) outcome = rng.chance(0.92) ? "auto-applied" : "proposed";
    else if (confidence > 0.85)
      outcome = rng.chance(0.6) ? "auto-applied" : "proposed";
    else if (confidence > 0.7)
      outcome = rng.chance(0.5) ? "proposed" : "escalated";
    else outcome = rng.chance(0.5) ? "escalated" : rng.chance(0.5) ? "overridden" : "rejected";

    out.push({
      id: `ACT-${String(i + 1).padStart(5, "0")}`,
      agentId,
      type,
      entityId: entity.id,
      summary: summaryFor(type, entity.id),
      confidence,
      outcome,
      amountUSD: rng.chance(0.8) ? rng.amount(1_200, 6_400_000) : undefined,
      timestamp: "2026-06-11",
      timeLabel: rng.pick(TIME_LABELS),
      reviewer:
        outcome === "escalated" || outcome === "overridden"
          ? rng.pick(reviewers).id
          : undefined,
      sourceRef: `${entity.erpInstance}·${rng.int(1000000, 9999999)}`,
    });
  }
  // Sort by time label (rough chronological for the live feed).
  return out.sort(
    (a, b) =>
      TIME_LABELS.indexOf(b.timeLabel) - TIME_LABELS.indexOf(a.timeLabel)
  );
}

export const AGENT_ACTIONS = buildActions();

export const AGENT_ACTION_STATS = {
  today: AGENT_ACTIONS_TODAY_TOTAL,
  autoApplied: AGENT_ACTIONS.filter((a) => a.outcome === "auto-applied").length,
  escalated: AGENT_ACTIONS.filter((a) => a.outcome === "escalated").length,
  sampled: AGENT_ACTIONS.length,
};
