// Close Cockpit plan — 12 phases A–L over the ~180 seeded CloseTasks, with a
// working-day timeline and a critical path. Humans and agents share one graph.
import type { CloseTask, CloseStatus } from "@/types";
import { TASKS } from "@/data/tasks";

export interface ClosePhase {
  id: string; // A–L
  name: string;
  wdStart: number;
  wdEnd: number;
  critical: boolean;
  leadAgentId?: string;
  description: string;
  tasks: CloseTask[];
  total: number;
  done: number;
  blocked: number;
  inProgress: number;
  progress: number; // 0..1
  status: CloseStatus;
}

interface PhaseDef {
  id: string;
  name: string;
  wdStart: number;
  wdEnd: number;
  critical: boolean;
  leadAgentId?: string;
  description: string;
}

const PHASE_DEFS: PhaseDef[] = [
  { id: "A", name: "Period Cut-off & Lock", wdStart: 1, wdEnd: 1, critical: true, description: "Lock sub-ledgers, load FX rates and freeze the period for posting." },
  { id: "B", name: "Sub-ledger Close", wdStart: 1, wdEnd: 2, critical: true, leadAgentId: "JE-04", description: "Close AR and AP sub-ledgers; post recurring and template journals." },
  { id: "C", name: "Bank & Cash Reconciliation", wdStart: 2, wdEnd: 2, critical: true, leadAgentId: "RX-01", description: "Reconcile bank and cash accounts to statements." },
  { id: "D", name: "Fixed Assets & Depreciation", wdStart: 2, wdEnd: 3, critical: false, leadAgentId: "JE-04", description: "Run depreciation and reconcile the fixed-asset register." },
  { id: "E", name: "Accruals & Provisions", wdStart: 3, wdEnd: 3, critical: false, leadAgentId: "AC-02", description: "Draft estimate-based accruals and update provisions." },
  { id: "F", name: "Intercompany", wdStart: 3, wdEnd: 3, critical: true, leadAgentId: "IC-03", description: "Match intercompany transactions and resolve mismatches." },
  { id: "G", name: "FX Revaluation & Translation", wdStart: 3, wdEnd: 4, critical: false, leadAgentId: "FX-01", description: "Revalue monetary items and translate trial balances (IAS 21)." },
  { id: "H", name: "GL Reconciliations", wdStart: 3, wdEnd: 4, critical: true, leadAgentId: "RX-01", description: "Reconcile remaining balance-sheet accounts and clear suspense." },
  { id: "I", name: "Consolidation", wdStart: 4, wdEnd: 5, critical: true, leadAgentId: "CN-01", description: "Stage eliminations, minority interest and CTA; consolidate the group." },
  { id: "J", name: "Flux / Variance Analysis", wdStart: 4, wdEnd: 5, critical: false, leadAgentId: "VR-02", description: "Generate flux analysis and management commentary." },
  { id: "K", name: "Tax & Management Review", wdStart: 4, wdEnd: 5, critical: true, leadAgentId: "TX-01", description: "Compute the tax provision and complete management review." },
  { id: "L", name: "Disclosures & Sign-off", wdStart: 5, wdEnd: 6, critical: true, leadAgentId: "DX-01", description: "Draft disclosures, tag filings and certify the close." },
];

function deriveStatus(tasks: CloseTask[]): CloseStatus {
  if (!tasks.length) return "not-started";
  const n = tasks.length;
  const done = tasks.filter((t) => t.status === "certified").length;
  const blocked = tasks.filter((t) => t.status === "blocked").length;
  const started = tasks.filter((t) => t.status !== "not-started").length;
  if (done === n) return "certified";
  if (blocked / n >= 0.15) return "blocked";
  if (done / n >= 0.7) return "review";
  if (started > 0) return "in-progress";
  return "not-started";
}

function buildPhases(): ClosePhase[] {
  return PHASE_DEFS.map((d) => {
    const tasks = TASKS.filter((t) => t.phase === d.id);
    const done = tasks.filter((t) => t.status === "certified").length;
    const blocked = tasks.filter((t) => t.status === "blocked").length;
    const inProgress = tasks.filter(
      (t) => t.status === "in-progress" || t.status === "review"
    ).length;
    return {
      ...d,
      tasks,
      total: tasks.length,
      done,
      blocked,
      inProgress,
      progress: tasks.length ? done / tasks.length : 0,
      status: deriveStatus(tasks),
    };
  });
}

export const PHASES = buildPhases();
export const phaseById = Object.fromEntries(PHASES.map((p) => [p.id, p]));

// Critical path through the close (ordered phase ids).
export const CRITICAL_PATH = PHASE_DEFS.filter((p) => p.critical).map((p) => p.id);

export const CLOSE_TIMELINE = {
  wdMin: 1,
  wdMax: 6,
  target: 4.5,
  actual: 5.8,
  currentWd: 3,
};

export const CLOSE_STATS = {
  phases: PHASES.length,
  phasesDone: PHASES.filter((p) => p.status === "certified").length,
  tasks: TASKS.length,
  blocked: TASKS.filter((t) => t.status === "blocked").length,
  onCriticalPath: TASKS.filter(
    (t) => CRITICAL_PATH.includes(t.phase) && t.status === "blocked"
  ).length,
};

// Blockers across the plan (for the cockpit side panel).
export const BLOCKERS = TASKS.filter((t) => t.status === "blocked").slice(0, 12);

// ----------------------------------------------------------------------------
// Phase detail — task list with dependencies and owners.
// ----------------------------------------------------------------------------
export interface PhaseTask extends CloseTask {
  dependsOn: string[]; // phase ids this task waits on
}

export interface PhaseDetail {
  phase: ClosePhase;
  prev?: ClosePhase;
  next?: ClosePhase;
  tasks: PhaseTask[];
}

export function getPhaseDetail(id: string): PhaseDetail | undefined {
  const phase = phaseById[id];
  if (!phase) return undefined;
  const idx = PHASES.findIndex((p) => p.id === id);
  const prev = idx > 0 ? PHASES[idx - 1] : undefined;
  const next = idx < PHASES.length - 1 ? PHASES[idx + 1] : undefined;

  // Each task depends on the prior phase; critical phases also depend on the
  // last upstream critical phase.
  const lastCritical = CRITICAL_PATH.filter(
    (c) => PHASES.findIndex((p) => p.id === c) < idx
  ).pop();

  const tasks: PhaseTask[] = phase.tasks.map((t) => {
    const deps = new Set<string>();
    if (prev) deps.add(prev.id);
    if (phase.critical && lastCritical && lastCritical !== prev?.id)
      deps.add(lastCritical);
    return { ...t, dependsOn: Array.from(deps) };
  });

  return { phase, prev, next, tasks };
}
