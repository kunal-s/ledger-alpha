import type { CloseTask, CloseStatus, TaskSeverity, SegmentCode } from "@/types";
import { ENTITIES } from "@/data/entities";
import { makeRng } from "@/data/rng";
import { PEOPLE } from "@/data/people";
import { AGENTS } from "@/data/agents";

const rng = makeRng(0x7a5c);

const COUNT = 180;

const PROCESSES = [
  { name: "Period Cut-off & Lock", phase: "A", wd: 1, agent: undefined },
  { name: "Sub-ledger Close — AR", phase: "B", wd: 1, agent: "JE-04" },
  { name: "Sub-ledger Close — AP", phase: "B", wd: 1, agent: "JE-04" },
  { name: "Bank Reconciliation", phase: "C", wd: 2, agent: "RX-01" },
  { name: "Fixed Assets & Depreciation", phase: "D", wd: 2, agent: "JE-04" },
  { name: "Accruals & Provisions", phase: "E", wd: 3, agent: "AC-02" },
  { name: "Intercompany Settlement", phase: "F", wd: 3, agent: "IC-03" },
  { name: "FX Revaluation", phase: "G", wd: 3, agent: "FX-01" },
  { name: "GL Reconciliations", phase: "H", wd: 3, agent: "RX-01" },
  { name: "Consolidation Staging", phase: "I", wd: 4, agent: "CN-01" },
  { name: "Flux / Variance Analysis", phase: "J", wd: 4, agent: "VR-02" },
  { name: "Tax Provision", phase: "K", wd: 4, agent: "TX-01" },
  { name: "Management Review", phase: "K", wd: 5, agent: undefined },
  { name: "Disclosure Drafting", phase: "L", wd: 5, agent: "DX-01" },
  { name: "Sign-off & Certification", phase: "L", wd: 5, agent: undefined },
];

// Current working day of the close (WD+3). Status is biased by a task's
// workday relative to "now" so the phase rail shows a believable wave:
// early phases mostly done, the current band in flight, later phases pending.
const CURRENT_WD = 3;

function statusWeights(wd: number): { s: CloseStatus; w: number }[] {
  const delta = wd - CURRENT_WD;
  if (delta <= -2)
    return [
      { s: "certified", w: 0.86 },
      { s: "review", w: 0.08 },
      { s: "in-progress", w: 0.04 },
      { s: "blocked", w: 0.02 },
    ];
  if (delta === -1)
    return [
      { s: "certified", w: 0.66 },
      { s: "review", w: 0.16 },
      { s: "in-progress", w: 0.12 },
      { s: "blocked", w: 0.06 },
    ];
  if (delta === 0)
    return [
      { s: "certified", w: 0.24 },
      { s: "review", w: 0.22 },
      { s: "in-progress", w: 0.34 },
      { s: "blocked", w: 0.14 },
      { s: "not-started", w: 0.06 },
    ];
  if (delta === 1)
    return [
      { s: "certified", w: 0.06 },
      { s: "review", w: 0.1 },
      { s: "in-progress", w: 0.4 },
      { s: "blocked", w: 0.08 },
      { s: "not-started", w: 0.36 },
    ];
  return [
    { s: "in-progress", w: 0.2 },
    { s: "blocked", w: 0.04 },
    { s: "not-started", w: 0.76 },
  ];
}

function pickStatus(wd: number): CloseStatus {
  let r = rng.next();
  for (const { s, w } of statusWeights(wd)) {
    if (r < w) return s;
    r -= w;
  }
  return "in-progress";
}

const SEVERITY: TaskSeverity[] = ["low", "medium", "high", "critical"];
const BLOCKED_REASONS = [
  "Awaiting bank statement feed (S4P-ME1)",
  "IC counterparty confirmation pending",
  "Source data late from Oracle Fusion",
  "Manual approval required — threshold breach",
  "Unresolved variance above tolerance",
  "Prior-period adjustment under review",
];

function buildTasks(): CloseTask[] {
  const out: CloseTask[] = [];
  const segments: SegmentCode[] = ["CPL", "CEP", "CIN", "CMT", "CCN", "CRE"];

  for (let i = 0; i < COUNT; i++) {
    const proc = rng.pick(PROCESSES);
    const entity = rng.pick(ENTITIES);
    const status = pickStatus(proc.wd);
    const automated = !!proc.agent && rng.chance(0.8);
    const severity =
      status === "blocked"
        ? rng.pick(["high", "critical"] as TaskSeverity[])
        : status === "review"
        ? rng.pick(["medium", "high"] as TaskSeverity[])
        : rng.pick(SEVERITY);

    const ownerType = automated ? "agent" : "human";
    const ownerId = automated
      ? proc.agent!
      : rng.pick(PEOPLE.filter((p) => !p.external)).id;

    const agent = automated ? AGENTS.find((a) => a.id === proc.agent) : undefined;

    out.push({
      id: `TASK-P06-${String(i + 1).padStart(3, "0")}`,
      title: `${proc.name} — ${entity.id}`,
      process: proc.name,
      phase: proc.phase,
      entityId: entity.id,
      segment: entity.segment ?? rng.pick(segments),
      workday: proc.wd,
      status,
      ownerType,
      ownerId,
      severity,
      dueLabel: `WD+${proc.wd} · ${rng.pick(["9:00 AM", "11:00 AM", "1:00 PM", "3:00 PM", "5:00 PM"])}`,
      automated,
      confidence: automated && agent ? agent.confidenceAvg : undefined,
      blockedReason: status === "blocked" ? rng.pick(BLOCKED_REASONS) : undefined,
    });
  }
  return out;
}

export const TASKS = buildTasks();

export const TASK_STATS = {
  total: TASKS.length,
  blocked: TASKS.filter((t) => t.status === "blocked").length,
  certified: TASKS.filter((t) => t.status === "certified").length,
  inReview: TASKS.filter((t) => t.status === "review").length,
};

// "My Close Queue" — tasks needing the active human (review/blocked + critical).
export const MY_QUEUE = TASKS.filter(
  (t) =>
    t.status === "review" ||
    t.status === "blocked" ||
    t.severity === "critical"
).slice(0, 24);
