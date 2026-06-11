// Audit & Evidence — PBC request list, evidence room and the external-auditor
// read-only view (David Brooks, Hartwell & Brent).
import { PEOPLE } from "@/data/people";
import { CONTROL_ACTIONS } from "@/data/controlPlane";
import { makeRng } from "@/data/rng";

const rng = makeRng(0xa110);

export const EXTERNAL_AUDITOR = PEOPLE.find((p) => p.external)!; // David Brooks

const preparers = PEOPLE.filter(
  (p) => p.role === "Financial Reporting Manager" || p.role === "GL Accountant"
);

export type PbcStatus = "requested" | "in-progress" | "provided" | "accepted";

export interface PbcItem {
  id: string;
  title: string;
  category: string;
  ownerId: string;
  dueLabel: string;
  status: PbcStatus;
  evidenceCount: number;
}

const PBC_DEFS: { title: string; category: string; status: PbcStatus }[] = [
  { title: "Bank reconciliations — all entities", category: "Reconciliations", status: "accepted" },
  { title: "Manual journal support (>USD 250K)", category: "Journals", status: "provided" },
  { title: "Intercompany confirmations", category: "Intercompany", status: "in-progress" },
  { title: "Consolidation eliminations workpaper", category: "Consolidation", status: "provided" },
  { title: "Goodwill impairment assessment", category: "Disclosures", status: "requested" },
  { title: "Agent control walkthrough — RX-01", category: "Controls", status: "accepted" },
  { title: "Pillar Two top-up computation", category: "Tax", status: "in-progress" },
  { title: "Revenue cut-off testing sample", category: "Journals", status: "requested" },
  { title: "Lease (IFRS 16) reconciliation", category: "Reconciliations", status: "provided" },
  { title: "Management override controls memo", category: "Controls", status: "accepted" },
];

export const PBC_ITEMS: PbcItem[] = PBC_DEFS.map((d, i) => ({
  id: `PBC-FY26-${String(i + 1).padStart(3, "0")}`,
  title: d.title,
  category: d.category,
  ownerId: preparers[i % preparers.length].id,
  dueLabel: `${12 + i} Jun 2026`,
  status: d.status,
  evidenceCount:
    d.status === "accepted" || d.status === "provided" ? rng.int(3, 28) : rng.int(0, 4),
}));

export const PBC_STATS = {
  total: PBC_ITEMS.length,
  accepted: PBC_ITEMS.filter((p) => p.status === "accepted").length,
  provided: PBC_ITEMS.filter((p) => p.status === "provided").length,
  outstanding: PBC_ITEMS.filter(
    (p) => p.status === "requested" || p.status === "in-progress"
  ).length,
};

// Evidence room — immutable evidence records, some reproducible via the
// Control Plane action reconstruction.
export interface EvidenceRecord {
  id: string;
  title: string;
  type: string;
  linkedRef: string;
  actionId?: string; // control action for "reproduce decision"
  entityId: string;
  hash: string;
  dateLabel: string;
  reproducible: boolean;
}

const EV_TYPES = [
  "Reconciliation certificate",
  "Journal evidence pack",
  "Agent action record",
  "Bank confirmation",
  "Control walkthrough",
  "Intercompany confirmation",
];

export const EVIDENCE_ROOM: EvidenceRecord[] = Array.from({ length: 14 }, (_, i) => {
  const action = CONTROL_ACTIONS[i * 7];
  const type = EV_TYPES[i % EV_TYPES.length];
  return {
    id: `EVD-${String(i + 1).padStart(4, "0")}`,
    title: `${type} — ${action.entityId}`,
    type,
    linkedRef: action.id,
    actionId: i % 3 !== 0 ? action.id : undefined,
    entityId: action.entityId,
    hash: `0x${(0xe1de + rng.int(100000, 999999)).toString(16)}${rng.int(100, 999).toString(16)}`,
    dateLabel: `${action.dateLabel} ${action.timeLabel}`,
    reproducible: i % 3 !== 0,
  };
});

export const AUDIT_STATS = {
  evidence: EVIDENCE_ROOM.length,
  reproducible: EVIDENCE_ROOM.filter((e) => e.reproducible).length,
  immutable: EVIDENCE_ROOM.length,
};
