// Control Plane / Glass Box — the provable action log. Each agent action is
// logged before→after, tied to evidence, and reconstructable WITHOUT model
// weights. Built from the deterministic AGENT_RUNS substrate.
import type { AgentActionOutcome } from "@/types";
import { AGENT_RUNS, type AgentRun } from "@/data/agentRuns";
import { agentsById } from "@/data/agents";
import { entitiesById } from "@/data/entities";
import { personName } from "@/data/people";
import { compactNumber } from "@/lib/format";
import { TIME_LABELS } from "@/data/pools";
import { pickFigureId } from "@/data/lineage";
import { makeRng } from "@/data/rng";

export type MaterialityBand = "Below" | "At" | "Above";

export interface ControlAction {
  id: string;
  agentId: string;
  agentName: string;
  type: string;
  action: string; // verb phrase
  targetSystem: string;
  entityId: string;
  beforeState: string;
  afterState: string;
  authBy: string;
  authByHuman: boolean;
  materialityUSD: number;
  materialityBand: MaterialityBand;
  reversible: boolean;
  outcome: AgentActionOutcome;
  confidence: number;
  dateLabel: string;
  timeLabel: string;
  sourceRef: string;
  live?: boolean;
}

// Materiality threshold for autonomous action (USD).
export const MATERIALITY_THRESHOLD = 250_000;

export function materialityBand(amountUSD: number): MaterialityBand {
  if (amountUSD >= 1_000_000) return "Above";
  if (amountUSD >= MATERIALITY_THRESHOLD) return "At";
  return "Below";
}

interface StateTemplate {
  action: string;
  before: (r: AgentRun) => string;
  after: (r: AgentRun) => string;
  policy: string;
}

const STATE: Record<string, StateTemplate> = {
  "RX-01": {
    action: "Reconciled account",
    before: () => "Uncertified · GL ≠ sub-ledger",
    after: () => "Auto-certified · tied out within tolerance",
    policy: "GAP-04 Account Reconciliation",
  },
  "JE-04": {
    action: "Posted journal",
    before: () => "Draft (unposted)",
    after: (r) => `Posted · ${r.id.replace("RUN", "JE")}`,
    policy: "GAP-11 Journal Entry Controls",
  },
  "IC-03": {
    action: "Matched intercompany",
    before: () => "Unmatched IC pair",
    after: () => "Matched & cleared for settlement",
    policy: "GAP-07 Intercompany Matching",
  },
  "FX-01": {
    action: "Translated trial balance",
    before: (r) => `Functional TB (${entitiesById[r.entityId]?.functionalCcy ?? "—"})`,
    after: () => "Translated to USD · CTA to OCI",
    policy: "IAS 21 Translation Policy",
  },
  "AC-02": {
    action: "Drafted accrual",
    before: () => "No accrual booked",
    after: (r) => `Accrual drafted USD ${compactNumber(r.materialityUSD)}`,
    policy: "GAP-09 Accruals & Estimates",
  },
  "VR-02": {
    action: "Generated variance narrative",
    before: () => "No commentary",
    after: () => "Flux narrative generated (P06 vs P05)",
    policy: "GAP-15 Management Commentary",
  },
  "CN-01": {
    action: "Staged consolidation",
    before: () => "Entity unstaged",
    after: () => "Staged · elimination posted",
    policy: "GAP-20 Consolidation",
  },
  "DX-01": {
    action: "Tagged disclosure",
    before: () => "Untagged note",
    after: () => "Tagged (iXBRL) against taxonomy",
    policy: "GAP-22 Disclosure & Tagging",
  },
  "TX-01": {
    action: "Computed tax top-up",
    before: () => "No Pillar Two top-up",
    after: () => "Top-up draft computed",
    policy: "GAP-24 Tax / Pillar Two",
  },
};

export function policyFor(agentId: string): string {
  return STATE[agentId]?.policy ?? "Group Accounting Policy";
}

function toAction(r: AgentRun): ControlAction {
  const agent = agentsById[r.agentId];
  const tpl = STATE[r.agentId];
  const human = r.outcome === "escalated" || r.outcome === "overridden";
  return {
    id: r.id,
    agentId: r.agentId,
    agentName: agent.fullName,
    type: agent.domain,
    action: tpl?.action ?? "Action",
    targetSystem: r.targetSystem,
    entityId: r.entityId,
    beforeState: tpl ? tpl.before(r) : "—",
    afterState: tpl ? tpl.after(r) : "—",
    authBy: human && r.reviewer ? personName(r.reviewer) : `Autonomous · ${r.agentId}`,
    authByHuman: human && !!r.reviewer,
    materialityUSD: r.materialityUSD,
    materialityBand: materialityBand(r.materialityUSD),
    reversible: r.reversible,
    outcome: r.outcome,
    confidence: r.confidence,
    dateLabel: r.dateLabel,
    timeLabel: r.timeLabel,
    sourceRef: `${r.targetSystem}·${entitiesById[r.entityId]?.erp.includes("SAP") ? "BKPF" : "GL"}·${r.id.slice(-4)}`,
  };
}

const DATE_RANK: Record<string, number> = {
  "11 Jun": 3,
  "10 Jun": 2,
  "9 Jun": 1,
  "8 Jun": 0,
};
const timeRank = (l: string) => TIME_LABELS.indexOf(l);

export const CONTROL_ACTIONS: ControlAction[] = Object.values(AGENT_RUNS)
  .flat()
  .map(toAction)
  .sort(
    (a, b) =>
      (DATE_RANK[b.dateLabel] ?? 0) - (DATE_RANK[a.dateLabel] ?? 0) ||
      timeRank(b.timeLabel) - timeRank(a.timeLabel)
  );

export const actionById: Record<string, ControlAction> = Object.fromEntries(
  CONTROL_ACTIONS.map((a) => [a.id, a])
);

export const CONTROL_STATS = {
  today: 3284,
  logged: CONTROL_ACTIONS.length,
  autonomous: CONTROL_ACTIONS.filter((a) => !a.authByHuman).length,
  reversible: CONTROL_ACTIONS.filter((a) => a.reversible).length,
  above: CONTROL_ACTIONS.filter((a) => a.materialityBand === "Above").length,
};

// ----------------------------------------------------------------------------
// Live append — simple interval-driven synthetic actions (motion only).
// ----------------------------------------------------------------------------
const liveRng = makeRng(0xf17e);
let liveCounter = 1;

export function makeLiveAction(clockLabel: string): ControlAction {
  // Draw a template action and freshen its timestamp.
  const base =
    CONTROL_ACTIONS[liveRng.int(0, Math.min(80, CONTROL_ACTIONS.length - 1))];
  const n = liveCounter++;
  return {
    ...base,
    id: `${base.id}-L${n}`,
    dateLabel: "11 Jun",
    timeLabel: clockLabel,
    live: true,
  };
}

// ----------------------------------------------------------------------------
// Action reconstruction (detail)
// ----------------------------------------------------------------------------
export interface EvidenceItem {
  kind: "source" | "policy" | "comparator";
  label: string;
  ref: string;
  detail: string;
  figureId?: string; // deep-links into Lineage when present
}

export interface AuthStep {
  title: string;
  detail: string;
  actor: string;
  done: boolean;
}

export interface ActionReconstruction {
  action: ControlAction;
  evidence: EvidenceItem[];
  authTrail: AuthStep[];
  priorPeriodUSD: number;
  deltaPct: number;
  evidenceHash: string;
}

export function getActionReconstruction(
  id: string
): ActionReconstruction | undefined {
  const action = actionById[id] ?? actionById[id.replace(/-L\d+$/, "")];
  if (!action) return undefined;

  const entity = entitiesById[action.entityId];
  const rng = makeRng(
    0xe000 + id.split("").reduce((s, c) => s + c.charCodeAt(0), 0)
  );

  const priorPeriodUSD = action.materialityUSD * rng.range(0.9, 1.08);
  const deltaPct =
    ((action.materialityUSD - priorPeriodUSD) / priorPeriodUSD) * 100;

  const evidence: EvidenceItem[] = [
    {
      kind: "source",
      label: "Source document",
      ref: action.sourceRef,
      detail: `Extracted from ${entity?.erp ?? "ERP"} ${action.targetSystem} on ${action.dateLabel}.`,
    },
    {
      kind: "policy",
      label: "Policy reference",
      ref: policyFor(action.agentId),
      detail: "Applied accounting policy and threshold rules from the Knowledge Layer.",
    },
    {
      kind: "comparator",
      label: "Prior-period comparator",
      ref: `P05 · ${action.entityId}`,
      detail: `P05 value USD ${compactNumber(priorPeriodUSD)} (Δ ${deltaPct >= 0 ? "+" : ""}${deltaPct.toFixed(1)}%).`,
      figureId: pickFigureId(action.id),
    },
  ];

  const authTrail: AuthStep[] = [
    {
      title: "Action initiated",
      detail: `${action.agentName} triggered under autonomy policy for ${action.type}.`,
      actor: action.agentId,
      done: true,
    },
    {
      title: "Policy check passed",
      detail: `${policyFor(action.agentId)} satisfied; inputs validated against the canonical model.`,
      actor: action.agentId,
      done: true,
    },
    {
      title: `Materiality ${action.materialityBand.toLowerCase()} threshold`,
      detail: `USD ${compactNumber(action.materialityUSD)} vs USD ${compactNumber(MATERIALITY_THRESHOLD)} autonomy threshold.`,
      actor: "Control Plane",
      done: true,
    },
    action.authByHuman
      ? {
          title: "Four-eyes authorization",
          detail: `Routed to ${action.authBy} who approved under segregation-of-duties controls.`,
          actor: action.authBy,
          done: true,
        }
      : {
          title: "Authorized autonomously",
          detail: "Confidence and materiality within autonomous bounds — applied without human action.",
          actor: action.agentId,
          done: true,
        },
    {
      title: "Evidence written",
      detail: "Immutable evidence record appended to the Audit & Evidence ledger.",
      actor: "Control Plane",
      done: true,
    },
  ];

  const evidenceHash = `0x${(0xa11ce + rng.int(100000, 999999)).toString(16)}${rng.int(1000, 9999).toString(16)}`;

  return { action, evidence, authTrail, priorPeriodUSD, deltaPct, evidenceHash };
}
