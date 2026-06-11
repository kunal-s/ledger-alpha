// Command Center derived selectors — built from the seeded populations so the
// dashboard reconciles with the rest of the app. Deterministic ordering.
import type { TaskSeverity } from "@/types";
import { RECONCILIATIONS } from "@/data/reconciliations";
import { IC_PAIRS } from "@/data/intercompany";
import { ENTITIES, entitiesById } from "@/data/entities";
import { AGENT_ACTIONS } from "@/data/agentActions";
import { agentsById } from "@/data/agents";
import { PEOPLE } from "@/data/people";
import { TIME_LABELS } from "@/data/pools";
import { makeRng } from "@/data/rng";

const timeRank = (label: string) => {
  const i = TIME_LABELS.indexOf(label);
  return i === -1 ? -1 : i;
};

// ----------------------------------------------------------------------------
// Top exceptions — recon exceptions + IC mismatches, ranked by impact.
// ----------------------------------------------------------------------------
export interface ExceptionItem {
  id: string;
  kind: "ic" | "recon";
  title: string;
  detail: string;
  amountUSD: number;
  ageDays: number;
  severity: TaskSeverity;
  route: string;
  sourceRef: string;
  confidence?: number;
  agentId?: string;
}

function severityFor(amount: number, age: number): TaskSeverity {
  if (amount >= 1_000_000 || age >= 12) return "critical";
  if (amount >= 300_000 || age >= 7) return "high";
  if (amount >= 50_000 || age >= 4) return "medium";
  return "low";
}

const reconExceptions: ExceptionItem[] = RECONCILIATIONS.filter(
  (r) => r.status === "exception" || r.status === "escalated"
)
  .map((r) => {
    const age = 2 + r.agedItems * 2;
    const amt = Math.abs(r.varianceUSD);
    return {
      id: r.id,
      kind: "recon" as const,
      title: `${r.id} · ${entitiesById[r.entityId]?.id ?? r.entityId}`,
      detail: `${r.account} — unexplained variance, aged ${age}d`,
      amountUSD: amt,
      ageDays: age,
      severity: severityFor(amt, age),
      route: "/reconciliations",
      sourceRef: r.sourceRef,
      confidence: r.confidence,
      agentId: r.agentId,
    };
  })
  .sort((a, b) => b.amountUSD - a.amountUSD)
  .slice(0, 6);

const icExceptions: ExceptionItem[] = IC_PAIRS.filter(
  (p) => p.status === "mismatch" || p.status === "disputed"
)
  .map((p) => {
    const from = entitiesById[p.fromEntityId]?.id ?? p.fromEntityId;
    const to = entitiesById[p.toEntityId]?.id ?? p.toEntityId;
    const amt = Math.abs(p.differenceUSD);
    return {
      id: p.id,
      kind: "ic" as const,
      title: `${from} ↔ ${to}`,
      detail: `${p.category} ${p.status === "disputed" ? "dispute" : "rate break"}, aged ${p.ageDays}d`,
      amountUSD: amt,
      ageDays: p.ageDays,
      severity: severityFor(amt, p.ageDays),
      route: "/intercompany",
      sourceRef: p.sourceRef,
      confidence: p.confidence,
      agentId: p.agentId,
    };
  })
  .sort((a, b) => b.amountUSD - a.amountUSD)
  .slice(0, 6);

const SEV_RANK: Record<TaskSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const TOP_EXCEPTIONS: ExceptionItem[] = [...icExceptions, ...reconExceptions]
  .sort(
    (a, b) =>
      SEV_RANK[a.severity] - SEV_RANK[b.severity] || b.amountUSD - a.amountUSD
  )
  .slice(0, 7);

export const OPEN_EXCEPTION_COUNT =
  RECONCILIATIONS.filter(
    (r) => r.status === "exception" || r.status === "escalated"
  ).length +
  IC_PAIRS.filter((p) => p.status === "mismatch" || p.status === "disputed")
    .length;

// ----------------------------------------------------------------------------
// Certifications awaiting Helena — entities in review, with readiness conf.
// ----------------------------------------------------------------------------
export interface CertItem {
  entityId: string;
  name: string;
  segment: string;
  status: string;
  confidence: number;
  controller: string;
}

const certRng = makeRng(0xce47);

export const CERTIFICATIONS: CertItem[] = ENTITIES.filter(
  (e) => e.closeStatus === "review"
)
  .slice(0, 8)
  .map((e) => ({
    entityId: e.id,
    name: e.name,
    segment: e.segment,
    status: "Awaiting sign-off",
    confidence: certRng.range(0.86, 0.991),
    controller: e.controller,
  }))
  .sort((a, b) => b.confidence - a.confidence);

// ----------------------------------------------------------------------------
// Activity stream — 15 mixed human + agent rows, newest first.
// ----------------------------------------------------------------------------
export interface ActivityItem {
  id: string;
  actorType: "agent" | "human";
  actor: string;
  agentId?: string;
  summary: string;
  timeLabel: string;
  confidence?: number;
  sourceRef?: string;
  outcome?: string;
}

// Agent activity from the live action feed (carries confidence + trace).
const agentActivity: ActivityItem[] = AGENT_ACTIONS.slice(0, 11).map((a) => ({
  id: a.id,
  actorType: "agent",
  actor: agentsById[a.agentId]?.fullName ?? a.agentId,
  agentId: a.agentId,
  summary: a.summary,
  timeLabel: a.timeLabel,
  confidence: a.confidence,
  sourceRef: a.sourceRef,
  outcome: a.outcome,
}));

// A handful of human actions interleaved.
const person = (id: string) => PEOPLE.find((p) => p.id === id)?.name ?? id;

const humanActivity: ActivityItem[] = [
  {
    id: "H-1",
    actorType: "human",
    actor: person("P-003"),
    summary: "Resolved IC mismatch CG-CPL-AE-01 ↔ CG-CEP-IN-04 — reclassified royalty accrual",
    timeLabel: "9:33 AM",
  },
  {
    id: "H-2",
    actorType: "human",
    actor: person("P-001"),
    summary: "Certified CG-CPL-SG-01 close package for P06 FY26",
    timeLabel: "9:08 AM",
  },
  {
    id: "H-3",
    actorType: "human",
    actor: person("P-006"),
    summary: "Overrode AC-02 accrual estimate on CG-CMT-DE-02 — adjusted to contract terms",
    timeLabel: "8:52 AM",
  },
  {
    id: "H-4",
    actorType: "human",
    actor: person("P-002"),
    summary: "Approved consolidation staging journals for CEP segment",
    timeLabel: "8:11 AM",
  },
  {
    id: "H-5",
    actorType: "human",
    actor: person("P-011"),
    summary: "Reviewed Pillar Two top-up draft for CG-CIN-IN-02",
    timeLabel: "7:29 AM",
  },
];

export const ACTIVITY_FEED: ActivityItem[] = [...agentActivity, ...humanActivity]
  .sort((a, b) => timeRank(b.timeLabel) - timeRank(a.timeLabel))
  .slice(0, 15);
