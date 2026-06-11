// Per-agent run history, override trends and reasoning traces (deterministic).
import type { AgentActionOutcome } from "@/types";
import { AGENTS, agentsById } from "@/data/agents";
import { ENTITIES } from "@/data/entities";
import { TIME_LABELS } from "@/data/pools";
import { PEOPLE } from "@/data/people";
import { makeRng } from "@/data/rng";

export type MaterialityTier = "Low" | "Medium" | "High" | "Material";

export interface AgentRun {
  id: string; // RUN-RX01-20260610-0884
  agentId: string;
  targetSystem: string; // ERP instance
  entityId: string;
  materialityUSD: number;
  materialityTier: MaterialityTier;
  reversible: boolean;
  outcome: AgentActionOutcome;
  confidence: number;
  dateCode: string; // 20260610
  dateLabel: string; // 10 Jun
  timeLabel: string; // 11:08 AM
  durationMs: number;
  summary: string;
  reviewer?: string;
}

const DATES = [
  { code: "20260611", label: "11 Jun" },
  { code: "20260610", label: "10 Jun" },
  { code: "20260609", label: "9 Jun" },
  { code: "20260608", label: "8 Jun" },
];

function tierOf(a: number): MaterialityTier {
  if (a >= 5_000_000) return "Material";
  if (a >= 500_000) return "High";
  if (a >= 50_000) return "Medium";
  return "Low";
}

const RUN_SUMMARY: Record<string, (e: string) => string> = {
  "RX-01": (e) => `Reconciled balance-sheet account for ${e}`,
  "JE-04": (e) => `Posted recurring journal batch for ${e}`,
  "IC-03": (e) => `Matched intercompany transactions for ${e}`,
  "FX-01": (e) => `Translated trial balance to USD for ${e}`,
  "AC-02": (e) => `Drafted accrual estimate for ${e}`,
  "VR-02": (e) => `Generated flux narrative for ${e}`,
  "CN-01": (e) => `Staged consolidation eliminations for ${e}`,
  "DX-01": (e) => `Tagged disclosure note for ${e}`,
  "TX-01": (e) => `Computed Pillar Two top-up draft for ${e}`,
};

function buildRuns(agentId: string): AgentRun[] {
  const agent = agentsById[agentId];
  const rng = makeRng(
    0x4000 + agentId.split("").reduce((s, c) => s + c.charCodeAt(0), 0)
  );
  const count = 28;
  const runs: AgentRun[] = [];

  for (let i = 0; i < count; i++) {
    const entity = ENTITIES[rng.int(0, ENTITIES.length - 1)];
    // Log-distributed materiality: most actions are small, with a long tail of
    // large items — so most fall below the autonomy threshold.
    const amt =
      Math.round((2_400 * Math.pow(9_200_000 / 2_400, rng.next())) * 100) / 100;
    const conf = Math.min(
      0.999,
      Math.max(0.42, agent.confidenceAvg + rng.range(-0.14, 0.04))
    );
    let outcome: AgentActionOutcome;
    if (conf > 0.95) outcome = rng.chance(0.9) ? "auto-applied" : "proposed";
    else if (conf > 0.86)
      outcome = rng.chance(0.62) ? "auto-applied" : "proposed";
    else if (conf > 0.72) outcome = rng.chance(0.5) ? "proposed" : "escalated";
    else
      outcome = rng.chance(0.45)
        ? "escalated"
        : rng.chance(0.5)
        ? "overridden"
        : "proposed";

    const date = DATES[Math.min(DATES.length - 1, Math.floor(i / 8))];
    const seq = 100 + i * 31 + rng.int(0, 28);
    runs.push({
      id: `RUN-${agentId.replace("-", "")}-${date.code}-${String(seq).padStart(4, "0")}`,
      agentId,
      targetSystem: entity.erpInstance,
      entityId: entity.id,
      materialityUSD: amt,
      materialityTier: tierOf(amt),
      reversible: agent.domain.includes("Disclosure") ? false : rng.chance(0.82),
      outcome,
      confidence: conf,
      dateCode: date.code,
      dateLabel: date.label,
      timeLabel: TIME_LABELS[rng.int(0, TIME_LABELS.length - 1)],
      durationMs: rng.int(220, 4200),
      summary: (RUN_SUMMARY[agentId] ?? ((e: string) => `Action on ${e}`))(
        entity.id
      ),
      reviewer:
        outcome === "escalated" || outcome === "overridden"
          ? PEOPLE.filter((p) => !p.external)[
              rng.int(0, PEOPLE.filter((p) => !p.external).length - 1)
            ].id
          : undefined,
    });
  }
  return runs;
}

export const AGENT_RUNS: Record<string, AgentRun[]> = Object.fromEntries(
  AGENTS.map((a) => [a.id, buildRuns(a.id)])
);

// ----------------------------------------------------------------------------
// Override trend — 30-day series (override rate %) ending at the agent's rate.
// ----------------------------------------------------------------------------
export interface OverridePoint {
  day: string;
  value: number;
}

function buildOverrideTrend(agentId: string): OverridePoint[] {
  const agent = agentsById[agentId];
  const rng = makeRng(0x6000 + agentId.charCodeAt(0) * 7 + agentId.charCodeAt(3));
  const end = agent.humanOverrideRate * 100;
  const start = end * (agent.maturity === "Early" ? 1.5 : 1.9);
  const pts: OverridePoint[] = [];
  const N = 30;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const eased = t * t * (3 - 2 * t);
    const base = start + (end - start) * eased;
    const jitter = (rng.next() - 0.5) * end * 0.5 * (1 - t * 0.5);
    const v = i === N - 1 ? end : Math.max(0, base + jitter);
    pts.push({ day: `D-${N - 1 - i}`, value: Number(v.toFixed(2)) });
  }
  return pts;
}

export const OVERRIDE_TRENDS: Record<string, OverridePoint[]> =
  Object.fromEntries(AGENTS.map((a) => [a.id, buildOverrideTrend(a.id)]));

// ----------------------------------------------------------------------------
// Reasoning trace — one representative run expanded into reasoning steps.
// ----------------------------------------------------------------------------
export interface TraceStep {
  key: "input" | "policy" | "candidate" | "decision" | "confidence";
  label: string;
  title: string;
  body: string;
  meta?: string;
}

interface TraceTemplate {
  policyRef: string;
  steps: (run: AgentRun) => Omit<TraceStep, "label">[];
}

const POLICY_LABELS: Record<TraceStep["key"], string> = {
  input: "Input",
  policy: "Policy reference",
  candidate: "Candidate",
  decision: "Decision",
  confidence: "Confidence",
};

const TRACE_TEMPLATES: Record<string, TraceTemplate> = {
  "RX-01": {
    policyRef: "GAP-04 Account Reconciliation · IAS 1",
    steps: (r) => [
      {
        key: "input",
        title: "Ingested GL & sub-ledger balances",
        body: `Pulled GL balance and sub-ledger detail for account on ${r.entityId} from ${r.targetSystem}; ${r.materialityTier} materiality.`,
        meta: `${r.targetSystem} · FBL3N extract`,
      },
      {
        key: "policy",
        title: "Applied reconciliation policy GAP-04",
        body: "Tolerance band ±USD 250 or 0.1% of balance; aged items > 30d require explanation; supporting documentation must be attached.",
        meta: "Knowledge Layer · GAP-04",
      },
      {
        key: "candidate",
        title: "Computed variance & proposed certification",
        body: "GL vs sub-ledger variance within tolerance; no aged items above threshold. Candidate: auto-certify with evidence package.",
      },
      {
        key: "decision",
        title:
          r.outcome === "auto-applied"
            ? "Auto-certified"
            : "Proposed for human review",
        body:
          r.outcome === "auto-applied"
            ? "Variance within tolerance and policy satisfied — certified autonomously, evidence written to Audit & Evidence."
            : "Variance near tolerance edge — routed to preparer for confirmation before certification.",
        meta: r.reviewer ? "Routed to reviewer" : "No human required",
      },
      {
        key: "confidence",
        title: `${(r.confidence * 100).toFixed(1)}% confidence`,
        body: "Self-assessed certainty from tolerance margin, documentation completeness and prior-period consistency.",
      },
    ],
  },
  "JE-04": {
    policyRef: "GAP-11 Journal Entry Controls",
    steps: (r) => [
      {
        key: "input",
        title: "Loaded recurring JE template",
        body: `Recurring template for ${r.entityId} fired on schedule; source amounts read from ${r.targetSystem}.`,
        meta: `${r.targetSystem} · template engine`,
      },
      {
        key: "policy",
        title: "Validated against JE controls GAP-11",
        body: "Debit/credit balanced, account combination permitted, period open, amount within recurring tolerance vs prior period.",
        meta: "Knowledge Layer · GAP-11",
      },
      {
        key: "candidate",
        title: "Prepared balanced journal batch",
        body: "Candidate batch balances to zero; all account combinations valid; variance vs prior month within 5%.",
      },
      {
        key: "decision",
        title: r.outcome === "auto-applied" ? "Posted" : "Held for review",
        body:
          r.outcome === "auto-applied"
            ? "All controls passed — posted to the ledger; reversal scheduled where applicable."
            : "Amount variance exceeded recurring tolerance — held for preparer confirmation.",
      },
      {
        key: "confidence",
        title: `${(r.confidence * 100).toFixed(1)}% confidence`,
        body: "Driven by template determinism and prior-period amount consistency.",
      },
    ],
  },
  "IC-03": {
    policyRef: "GAP-07 Intercompany Matching · IAS 24",
    steps: (r) => [
      {
        key: "input",
        title: "Paired intercompany ledgers",
        body: `Matched counterpart entries for ${r.entityId} against partner entity ledgers from ${r.targetSystem}.`,
        meta: `${r.targetSystem} · IC ledger`,
      },
      {
        key: "policy",
        title: "Applied IC matching rules GAP-07",
        body: "Match on counterparty, currency, amount within ±USD 1,000, and transaction category; FX timing differences netted.",
        meta: "Knowledge Layer · GAP-07",
      },
      {
        key: "candidate",
        title: "Proposed match / mismatch classification",
        body: `Difference computed; ${r.materialityTier} materiality. Candidate: ${r.outcome === "escalated" ? "flag mismatch for both stewards" : "confirm match"}.`,
      },
      {
        key: "decision",
        title:
          r.outcome === "escalated"
            ? "Escalated mismatch"
            : "Matched & cleared",
        body:
          r.outcome === "escalated"
            ? "Difference above tolerance attributed to a rate break — escalated to both entity stewards."
            : "Within tolerance — matched and cleared for settlement.",
        meta: r.reviewer ? "Routed to steward" : undefined,
      },
      {
        key: "confidence",
        title: `${(r.confidence * 100).toFixed(1)}% confidence`,
        body: "From amount proximity, counterparty certainty and category agreement.",
      },
    ],
  },
};

// Generic fallback template for agents without a bespoke trace.
function genericTemplate(agentId: string): TraceTemplate {
  const agent = agentsById[agentId];
  return {
    policyRef: `${agent.domain} policy`,
    steps: (r) => [
      {
        key: "input",
        title: `Ingested inputs for ${r.entityId}`,
        body: `Read source data for ${r.entityId} from ${r.targetSystem}; ${r.materialityTier} materiality.`,
        meta: r.targetSystem,
      },
      {
        key: "policy",
        title: "Referenced applicable accounting policy",
        body: `Evaluated against the ${agent.domain.toLowerCase()} policy and Group accounting standards in the Knowledge Layer.`,
        meta: "Knowledge Layer",
      },
      {
        key: "candidate",
        title: "Produced candidate output",
        body: agent.scope,
      },
      {
        key: "decision",
        title:
          r.outcome === "auto-applied"
            ? "Applied autonomously"
            : r.outcome === "escalated"
            ? "Escalated for human judgment"
            : "Proposed for review",
        body:
          r.outcome === "auto-applied"
            ? "Policy satisfied and confidence above threshold — applied with full evidence trail."
            : "Below autonomy threshold for this maturity level — routed to a human owner.",
        meta: r.reviewer ? "Human in the loop" : undefined,
      },
      {
        key: "confidence",
        title: `${(r.confidence * 100).toFixed(1)}% confidence`,
        body: "Self-assessed certainty for this output.",
      },
    ],
  };
}

export function getReasoningTrace(agentId: string): {
  run: AgentRun;
  policyRef: string;
  steps: TraceStep[];
} {
  const runs = AGENT_RUNS[agentId];
  // Choose a representative run that exercises a decision.
  const run =
    runs.find((r) => r.outcome === "escalated" || r.outcome === "overridden") ??
    runs[0];
  const tpl = TRACE_TEMPLATES[agentId] ?? genericTemplate(agentId);
  const steps = tpl.steps(run).map((s) => ({
    ...s,
    label: POLICY_LABELS[s.key],
  }));
  return { run, policyRef: tpl.policyRef, steps };
}

export function getAgentDetailStats(agentId: string) {
  const runs = AGENT_RUNS[agentId];
  return {
    runs: runs.length,
    autoApplied: runs.filter((r) => r.outcome === "auto-applied").length,
    escalated: runs.filter((r) => r.outcome === "escalated").length,
    overridden: runs.filter((r) => r.outcome === "overridden").length,
    material: runs.filter(
      (r) => r.materialityTier === "Material" || r.materialityTier === "High"
    ).length,
  };
}
