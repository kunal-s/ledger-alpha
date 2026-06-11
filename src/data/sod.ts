// Segregation of Duties — agents (and key humans) as privileged users, the
// duty matrix, conflict flags and quarterly access-review status.
import { AGENTS } from "@/data/agents";

export const DUTIES = [
  "Prepare",
  "Post",
  "Reconcile",
  "Approve",
  "Certify",
  "Configure",
] as const;
export type Duty = (typeof DUTIES)[number];

export interface SodUser {
  id: string;
  name: string;
  kind: "agent" | "human";
  duties: Duty[];
  reviewStatus: "current" | "due" | "overdue";
  lastReviewed: string;
  reviewerId: string;
}

// Reviewer = Internal Audit lead (Kenji Watanabe).
const REVIEWER = "P-012";

// Agent duty grants (scoped to designed responsibilities).
const AGENT_DUTIES: Record<string, Duty[]> = {
  "RX-01": ["Reconcile", "Certify"], // self-cert below materiality → conflict (mitigated)
  "JE-04": ["Prepare", "Post"], // prepare+post → low-risk conflict
  "IC-03": ["Reconcile", "Prepare"],
  "FX-01": ["Post"],
  "AC-02": ["Prepare"],
  "VR-02": [], // narrative only — no posting rights
  "CN-01": ["Prepare", "Post", "Certify"], // staging conflict
  "DX-01": ["Configure"],
  "TX-01": ["Prepare"],
};

const REVIEW: Record<string, { s: SodUser["reviewStatus"]; last: string }> = {
  "RX-01": { s: "current", last: "12 May 2026" },
  "JE-04": { s: "current", last: "12 May 2026" },
  "IC-03": { s: "due", last: "14 Feb 2026" },
  "FX-01": { s: "current", last: "12 May 2026" },
  "AC-02": { s: "current", last: "12 May 2026" },
  "VR-02": { s: "current", last: "12 May 2026" },
  "CN-01": { s: "due", last: "14 Feb 2026" },
  "DX-01": { s: "overdue", last: "8 Nov 2025" },
  "TX-01": { s: "current", last: "12 May 2026" },
};

export const SOD_USERS: SodUser[] = AGENTS.map((a) => ({
  id: a.id,
  name: a.fullName,
  kind: "agent" as const,
  duties: AGENT_DUTIES[a.id] ?? [],
  reviewStatus: REVIEW[a.id]?.s ?? "current",
  lastReviewed: REVIEW[a.id]?.last ?? "12 May 2026",
  reviewerId: REVIEWER,
}));

// SoD conflict rules — incompatible duty pairs.
const CONFLICT_RULES: [Duty, Duty][] = [
  ["Prepare", "Approve"],
  ["Post", "Certify"],
  ["Reconcile", "Certify"],
  ["Prepare", "Certify"],
];

export interface SodConflict {
  userId: string;
  userName: string;
  duties: [Duty, Duty];
  severity: "high" | "medium";
  mitigated: boolean;
  mitigation: string;
}

export const SOD_CONFLICTS: SodConflict[] = SOD_USERS.flatMap((u) =>
  CONFLICT_RULES.filter(
    ([a, b]) => u.duties.includes(a) && u.duties.includes(b)
  ).map(([a, b]) => {
    const high = a === "Post" || b === "Certify";
    return {
      userId: u.id,
      userName: u.name,
      duties: [a, b] as [Duty, Duty],
      severity: high ? ("high" as const) : ("medium" as const),
      mitigated: true,
      mitigation:
        a === "Reconcile" && b === "Certify"
          ? "Auto-certification capped below materiality; four-eyes above threshold."
          : a === "Prepare" && b === "Post"
          ? "Posting gated by approval workflow and amount tolerance."
          : "Compensating control: human sign-off on consolidation staging.",
    };
  })
);

export function hasConflict(userId: string, duty: Duty): boolean {
  return SOD_CONFLICTS.some(
    (c) => c.userId === userId && c.duties.includes(duty)
  );
}

export const SOD_STATS = {
  users: SOD_USERS.length,
  conflicts: SOD_CONFLICTS.length,
  unmitigated: SOD_CONFLICTS.filter((c) => !c.mitigated).length,
  current: SOD_USERS.filter((u) => u.reviewStatus === "current").length,
  due: SOD_USERS.filter((u) => u.reviewStatus === "due").length,
  overdue: SOD_USERS.filter((u) => u.reviewStatus === "overdue").length,
};
