// My Close Queue — a unified operator inbox across tasks, journals,
// reconciliations and intercompany, scoped to the active role. Switching role
// re-scopes the work.
import type { AppRole } from "@/types";
import { TASKS } from "@/data/tasks";
import { JOURNALS } from "@/data/journals";
import { RECONCILIATIONS } from "@/data/reconciliations";
import { MISMATCH_QUEUE } from "@/data/icAnalysis";
import { phaseById } from "@/data/closePlan";

export type QueueKind = "task" | "journal" | "recon" | "ic";

export interface QueueItem {
  uid: string;
  kind: QueueKind;
  id: string; // display id (refId)
  route: string; // navigation target
  type: string;
  phase: string;
  entityId: string;
  dueWd: number;
  ownerId: string;
  ownerType: "agent" | "human";
  status: string;
  confidence?: number;
  materialityUSD: number;
  fourEyes: boolean;
  roles: AppRole[];
}

const APPROVAL_THRESHOLD = 250_000;
const wdOf = (phase: string) => phaseById[phase]?.wdEnd ?? 3;

// JE type → close phase.
const JE_PHASE: Record<string, string> = {
  Recurring: "B",
  Accrual: "E",
  Reclass: "H",
  Manual: "B",
  Topside: "I",
};

// Phase → the role that owns that phase's work.
const PHASE_ROLE: Record<string, AppRole> = {
  A: "GL Accountant",
  B: "GL Accountant",
  C: "GL Accountant",
  D: "GL Accountant",
  E: "GL Accountant",
  F: "Intercompany",
  G: "Consolidation",
  H: "GL Accountant",
  I: "Consolidation",
  J: "Financial Reporting Manager",
  K: "Tax Director",
  L: "Financial Reporting Manager",
};

const isTaxAccount = (account: string) =>
  account.includes("2410") || account.includes("2210") || /tax/i.test(account);

function buildItems(): QueueItem[] {
  const items: QueueItem[] = [];

  // Tasks needing action (in flight, in review or blocked).
  for (const t of TASKS.filter(
    (t) =>
      t.status === "review" ||
      t.status === "blocked" ||
      t.status === "in-progress"
  )) {
    const roles = new Set<AppRole>([PHASE_ROLE[t.phase] ?? "GL Accountant"]);
    if (t.phase === "K") roles.add("Financial Reporting Manager");
    if (t.phase === "G" || t.phase === "I") roles.add("Consolidation");
    if (t.status === "blocked" || t.severity === "critical")
      roles.add("Internal Audit");
    if (t.phase === "L") roles.add("External Auditor");
    items.push({
      uid: `q-${t.id}`,
      kind: "task",
      id: t.id,
      route: `/cockpit/phase/${t.phase}`,
      type: t.process,
      phase: t.phase,
      entityId: t.entityId,
      dueWd: t.workday,
      ownerId: t.ownerId,
      ownerType: t.ownerType,
      status: t.status,
      confidence: t.confidence,
      materialityUSD: t.severity === "critical" ? 1_200_000 : 80_000,
      fourEyes: false,
      roles: [...roles],
    });
  }

  // Journals awaiting approval.
  for (const j of JOURNALS.filter(
    (j) => j.status === "review" || j.status === "pending"
  ).slice(0, 140)) {
    const phase = JE_PHASE[j.jeType] ?? "B";
    const roles = new Set<AppRole>();
    if (j.source === "manual") roles.add("GL Accountant");
    if (j.jeType === "Accrual") roles.add("GL Accountant");
    if (j.jeType === "Topside") {
      roles.add("Consolidation");
      roles.add("Financial Reporting Manager");
    }
    if (j.jeType === "Recurring" || j.jeType === "Reclass")
      roles.add("GL Accountant");
    if (isTaxAccount(j.account)) roles.add("Tax Director");
    if (j.amountUSD >= 1_000_000) roles.add("Financial Reporting Manager");
    if (!roles.size) roles.add("GL Accountant");
    items.push({
      uid: `q-${j.id}`,
      kind: "journal",
      id: j.refId,
      route: `/journals/${j.id}`,
      type: `${j.jeType} JE`,
      phase,
      entityId: j.entityId,
      dueWd: wdOf(phase),
      ownerId: j.agentId ?? j.preparer,
      ownerType: j.agentId ? "agent" : "human",
      status: j.status,
      confidence: j.confidence,
      materialityUSD: j.amountUSD,
      fourEyes: j.status === "review" && j.amountUSD >= APPROVAL_THRESHOLD,
      roles: [...roles],
    });
  }

  // Reconciliations needing review.
  for (const r of RECONCILIATIONS.filter(
    (r) =>
      r.status === "pending-review" ||
      r.status === "exception" ||
      r.status === "escalated"
  ).slice(0, 140)) {
    const phase = r.accountType === "Bank" ? "C" : "H";
    const roles = new Set<AppRole>(["GL Accountant"]);
    const exception = r.status === "exception" || r.status === "escalated";
    if (r.accountType === "Intercompany") roles.add("Intercompany");
    if (r.accountType === "Suspense" || r.accountType === "Intercompany")
      roles.add("Consolidation");
    if (isTaxAccount(r.account)) roles.add("Tax Director");
    if (exception) {
      roles.add("Internal Audit");
      if (Math.abs(r.varianceUSD) >= APPROVAL_THRESHOLD) {
        roles.add("Financial Reporting Manager");
        roles.add("External Auditor");
      }
    }
    items.push({
      uid: `q-${r.id}`,
      kind: "recon",
      id: r.refId,
      route: `/reconciliations/${r.id}`,
      type: "Reconciliation",
      phase,
      entityId: r.entityId,
      dueWd: wdOf(phase),
      ownerId: r.agentId ?? r.preparer,
      ownerType: r.agentId ? "agent" : "human",
      status: r.status,
      confidence: r.confidence,
      materialityUSD: Math.abs(r.varianceUSD),
      fourEyes: exception && Math.abs(r.varianceUSD) >= APPROVAL_THRESHOLD,
      roles: [...roles],
    });
  }

  // Intercompany breaks.
  for (const p of MISMATCH_QUEUE) {
    const roles = new Set<AppRole>(["Intercompany"]);
    if (p.status === "disputed") roles.add("Internal Audit");
    items.push({
      uid: `q-${p.id}`,
      kind: "ic",
      id: p.id,
      route: `/intercompany/${p.id}`,
      type: `IC ${p.category}`,
      phase: "F",
      entityId: p.fromEntityId,
      dueWd: wdOf("F"),
      ownerId: p.agentId ?? p.owner,
      ownerType: p.agentId ? "agent" : "human",
      status: p.status,
      confidence: p.confidence,
      materialityUSD: Math.abs(p.differenceUSD),
      fourEyes: p.status === "disputed" && Math.abs(p.differenceUSD) >= APPROVAL_THRESHOLD,
      roles: [...roles],
    });
  }

  return items;
}

export const QUEUE_ITEMS = buildItems();

const STATUS_RANK: Record<string, number> = {
  escalated: 0,
  disputed: 0,
  exception: 1,
  blocked: 1,
  review: 2,
  "pending-review": 3,
  mismatch: 3,
  pending: 4,
};

export function getQueueForRole(role: AppRole): QueueItem[] {
  return QUEUE_ITEMS.filter((i) => i.roles.includes(role)).sort(
    (a, b) =>
      Number(b.fourEyes) - Number(a.fourEyes) ||
      (STATUS_RANK[a.status] ?? 9) - (STATUS_RANK[b.status] ?? 9) ||
      b.materialityUSD - a.materialityUSD
  );
}

export const ROLE_QUEUE_COUNTS: Record<string, number> = {};
(
  [
    "GL Accountant",
    "Intercompany",
    "Consolidation",
    "Financial Reporting Manager",
    "Tax Director",
    "Internal Audit",
    "External Auditor",
  ] as AppRole[]
).forEach((r) => {
  ROLE_QUEUE_COUNTS[r] = QUEUE_ITEMS.filter((i) => i.roles.includes(r)).length;
});
