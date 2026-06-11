import type { CloseTask, CloseStatus, TaskSeverity, SegmentCode } from "@/types";
import { ENTITIES } from "@/data/entities";
import { makeRng } from "@/data/rng";
import { PEOPLE } from "@/data/people";
import { AGENTS } from "@/data/agents";

const rng = makeRng(0x7a5c);

const COUNT = 180;

const PROCESSES = [
  { name: "Bank Reconciliation", wd: 2, agent: "RX-01" },
  { name: "Sub-ledger Close — AR", wd: 2, agent: "JE-04" },
  { name: "Sub-ledger Close — AP", wd: 2, agent: "JE-04" },
  { name: "Fixed Assets & Depreciation", wd: 2, agent: "JE-04" },
  { name: "Accruals & Provisions", wd: 3, agent: "AC-02" },
  { name: "Intercompany Settlement", wd: 3, agent: "IC-03" },
  { name: "FX Revaluation", wd: 3, agent: "FX-01" },
  { name: "GL Reconciliations", wd: 3, agent: "RX-01" },
  { name: "Flux / Variance Analysis", wd: 4, agent: "VR-02" },
  { name: "Consolidation Staging", wd: 4, agent: "CN-01" },
  { name: "Tax Provision", wd: 4, agent: "TX-01" },
  { name: "Disclosure Drafting", wd: 5, agent: "DX-01" },
  { name: "Management Review", wd: 4, agent: undefined },
  { name: "Sign-off & Certification", wd: 5, agent: undefined },
];

const STATUS_WEIGHTS: { s: CloseStatus; w: number }[] = [
  { s: "certified", w: 0.34 },
  { s: "review", w: 0.16 },
  { s: "in-progress", w: 0.28 },
  { s: "blocked", w: 0.08 },
  { s: "not-started", w: 0.14 },
];

function pickStatus(): CloseStatus {
  let r = rng.next();
  for (const { s, w } of STATUS_WEIGHTS) {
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
    const status = pickStatus();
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
