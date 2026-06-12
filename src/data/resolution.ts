// Resolution Hub — closes the loop on exceptions WITH the outside world.
// Every case carries the linked exception, an agent diagnosis, a unified
// channel-tagged thread and a decision log mirrored to the Control Plane.
// Channels are MOCKED (integration layer) — no real send.
import { RECONCILIATIONS } from "@/data/reconciliations";
import { MISMATCH_QUEUE } from "@/data/icAnalysis";
import { PEOPLE } from "@/data/people";
import { makeRng } from "@/data/rng";

export type CaseType = "Recon break" | "IC mismatch" | "JE query" | "GR/IR" | "Other";
export type CaseStatus =
  | "open"
  | "awaiting-vendor"
  | "awaiting-internal"
  | "resolved"
  | "escalated";
export type Channel = "Email" | "Teams" | "Slack" | "Vendor portal" | "Internal note";
export type AuthorType = "Human" | "Agent" | "Vendor";

export interface CaseMessage {
  id: string;
  author: string;
  authorType: AuthorType;
  channel: Channel;
  timeLabel: string;
  body: string;
  direction: "inbound" | "outbound";
  draft?: boolean;
  subject?: string;
}

export interface DecisionEntry {
  timeLabel: string;
  actor: string;
  action: string;
  detail: string;
}

export interface ResolutionCase {
  id: string;
  type: CaseType;
  linkedExceptionId: string;
  entityId: string;
  counterpartyEntityId?: string;
  counterparty: string;
  amountUSD: number;
  channels: Channel[];
  status: CaseStatus;
  ageDays: number;
  ownerId: string;
  agentId: string;
  diagnosis: string;
  suggestedResolution: string;
  confidence: number;
  sourceRef: string;
  thread: CaseMessage[];
  decisionLog: DecisionEntry[];
  agentDraft?: { channel: Channel; subject: string; body: string };
}

export const APPROVAL_THRESHOLD = 250_000;

const VENDORS = [
  "Bharat Industrial Supplies",
  "Gulf Marine Services LLC",
  "Rhine Logistics GmbH",
  "Pacific Freight Lines",
  "Saxon Steel Co",
  "Lumen Power Solutions",
  "Adriatic Shipping S.p.A.",
  "Meridian Components Ltd",
];

const owners = PEOPLE.filter(
  (p) => p.role === "Intercompany" || p.role === "GL Accountant"
);

// ----------------------------------------------------------------------------
// Two seeded demoable cases
// ----------------------------------------------------------------------------

// 1) Awaiting vendor — AC-02 drafted email pending Helena's approval.
const DEMO_AWAITING: ResolutionCase = {
  id: "CASE-2026-06-0231",
  type: "GR/IR",
  linkedExceptionId: "REC-192000-CG-CIN-IN-02",
  entityId: "CG-CIN-IN-02",
  counterparty: "Bharat Industrial Supplies",
  amountUSD: 318_400,
  channels: ["Email", "Vendor portal"],
  status: "awaiting-vendor",
  ageDays: 3,
  ownerId: "P-001", // Helena Vance
  agentId: "AC-02",
  diagnosis:
    "GR/IR imbalance on PO 4471 — goods receipt valued at 84.62 INR/USD, but the vendor remittance implies 84.10. The residual USD 318.4K cannot clear until the applied rate is confirmed.",
  suggestedResolution:
    "Query the vendor to confirm the FX rate applied to the remittance, then post a rate adjustment and clear the GR/IR balance before close.",
  confidence: 0.9,
  sourceRef: "S4P-IN1·GRIR·PO4471",
  agentDraft: {
    channel: "Email",
    subject: "Re: PO 4471 — GR/IR rate confirmation",
    body: "Re: PO 4471 — invoice posted at 84.62 INR/USD vs your remittance at 84.10; please confirm the rate applied so we can clear the GR/IR balance before close.",
  },
  thread: [
    {
      id: "m1",
      author: "AC-02 Accrual",
      authorType: "Agent",
      channel: "Internal note",
      timeLabel: "Wed 10 Jun 4:18 PM",
      direction: "inbound",
      body: "Detected GR/IR imbalance on PO 4471 (CG-CIN-IN-02). Goods receipt rate 84.62 INR/USD vs remittance-implied 84.10 — residual USD 318.4K. Drafted a vendor query for review.",
    },
    {
      id: "m2",
      author: "Aisha Okonkwo",
      authorType: "Human",
      channel: "Internal note",
      timeLabel: "Wed 10 Jun 5:02 PM",
      direction: "inbound",
      body: "Agree it's a rate mismatch. Routing to Helena to approve the vendor email before we send.",
    },
  ],
  decisionLog: [
    { timeLabel: "Wed 10 Jun 4:18 PM", actor: "AC-02 Accrual", action: "Case opened", detail: "GR/IR break on PO 4471 linked to REC-192000-CG-CIN-IN-02" },
    { timeLabel: "Wed 10 Jun 4:18 PM", actor: "AC-02 Accrual", action: "Diagnosis logged", detail: "Rate mismatch 84.62 vs 84.10 INR/USD · 90.0% confidence" },
    { timeLabel: "Wed 10 Jun 4:19 PM", actor: "AC-02 Accrual", action: "Draft prepared", detail: "Outbound email to Bharat Industrial Supplies — pending approval" },
    { timeLabel: "Wed 10 Jun 5:02 PM", actor: "Aisha Okonkwo", action: "Status → awaiting vendor", detail: "Escalated to Helena Vance for four-eyes send approval" },
  ],
};

// 2) Resolved — full closed thread on an IC rate break.
const DEMO_RESOLVED: ResolutionCase = {
  id: "CASE-2026-06-0188",
  type: "IC mismatch",
  linkedExceptionId: "IC-FY26-P06-0231",
  entityId: "CG-CPL-AE-01",
  counterpartyEntityId: "CG-CEP-IN-04",
  counterparty: "CEP Treasury — Jonas Werner",
  amountUSD: 2_300_000,
  channels: ["Email", "Teams"],
  status: "resolved",
  ageDays: 6,
  ownerId: "P-003", // Aisha Okonkwo
  agentId: "IC-03",
  diagnosis:
    "Intercompany rate break between CG-CPL-AE-01 and CG-CEP-IN-04 — the two legs were translated at different closing rates, giving a USD 2.3M difference on the settlement.",
  suggestedResolution:
    "Re-translate the counterparty leg at the P06 closing rate, confirm with CEP treasury, then post the FX adjustment and clear the pair for elimination.",
  confidence: 0.71,
  sourceRef: "IC-LEDGER·231·CPL-AE-01",
  thread: [
    {
      id: "r1",
      author: "IC-03 Matchbook",
      authorType: "Agent",
      channel: "Internal note",
      timeLabel: "Thu 5 Jun 9:12 AM",
      direction: "inbound",
      body: "Flagged rate break IC-CPL-AE-01 ↔ CEP-IN-04-0231 — USD 2.3M. Our leg at 3.6725 AED/USD vs counterparty 3.6700. Drafted a confirmation email.",
    },
    {
      id: "r2",
      author: "Aisha Okonkwo",
      authorType: "Human",
      channel: "Email",
      timeLabel: "Thu 5 Jun 10:04 AM",
      direction: "outbound",
      subject: "IC settlement CPL-AE-01 ↔ CEP-IN-04 — rate confirmation",
      body: "Re: IC settlement — our leg is booked at 3.6725 AED/USD vs your 3.6700; please confirm the closing rate applied so we can align the legs before close.",
    },
    {
      id: "r3",
      author: "Jonas Werner",
      authorType: "Vendor",
      channel: "Email",
      timeLabel: "Thu 5 Jun 2:41 PM",
      direction: "inbound",
      body: "Confirmed — we applied the 3.6700 group closing rate. Please adjust your leg to match; happy to net the difference in the June settlement run.",
    },
    {
      id: "r4",
      author: "IC-03 Matchbook",
      authorType: "Agent",
      channel: "Internal note",
      timeLabel: "Thu 5 Jun 3:08 PM",
      direction: "inbound",
      body: "Posted FX adjustment USD 2.3M to align CG-CPL-AE-01 at 3.6700. Pair now matched and cleared for elimination.",
    },
    {
      id: "r5",
      author: "Aisha Okonkwo",
      authorType: "Human",
      channel: "Internal note",
      timeLabel: "Thu 5 Jun 3:20 PM",
      direction: "inbound",
      body: "Confirmed cleared. Closing the case.",
    },
  ],
  decisionLog: [
    { timeLabel: "Thu 5 Jun 9:12 AM", actor: "IC-03 Matchbook", action: "Case opened", detail: "IC rate break USD 2.3M linked to IC-FY26-P06-0231" },
    { timeLabel: "Thu 5 Jun 10:04 AM", actor: "Aisha Okonkwo", action: "Message sent", detail: "Outbound email to CEP treasury (four-eyes approved · above materiality)" },
    { timeLabel: "Thu 5 Jun 2:41 PM", actor: "Jonas Werner", action: "Reply received", detail: "Counterparty confirmed 3.6700 closing rate" },
    { timeLabel: "Thu 5 Jun 3:08 PM", actor: "IC-03 Matchbook", action: "Adjustment posted", detail: "FX adjustment USD 2.3M — pair matched" },
    { timeLabel: "Thu 5 Jun 3:20 PM", actor: "Aisha Okonkwo", action: "Status → resolved", detail: "Break cleared; case closed" },
  ],
};

// ----------------------------------------------------------------------------
// Generated cases
// ----------------------------------------------------------------------------
const rng = makeRng(0xd220);

const TYPE_CHANNELS: Record<CaseType, Channel[]> = {
  "GR/IR": ["Email", "Vendor portal"],
  "JE query": ["Email", "Internal note"],
  "IC mismatch": ["Teams", "Email"],
  "Recon break": ["Email", "Internal note"],
  Other: ["Slack", "Internal note"],
};

const TYPE_AGENT: Record<CaseType, string> = {
  "GR/IR": "AC-02",
  "JE query": "JE-04",
  "IC mismatch": "IC-03",
  "Recon break": "RX-01",
  Other: "RX-01",
};

const STATUSES: CaseStatus[] = [
  "open",
  "awaiting-vendor",
  "awaiting-internal",
  "escalated",
];

function buildGenerated(): ResolutionCase[] {
  const reconBreaks = RECONCILIATIONS.filter(
    (r) => r.status === "exception" || r.status === "escalated"
  );
  const out: ResolutionCase[] = [];

  // 21 open generated + 2 extra resolved → with the 2 demo cases gives 23 open.
  const plan: { type: CaseType; status: CaseStatus }[] = [];
  const openTypes: CaseType[] = ["Recon break", "JE query", "GR/IR", "IC mismatch", "Other"];
  for (let i = 0; i < 22; i++) {
    plan.push({
      type: openTypes[i % openTypes.length],
      status: STATUSES[rng.int(0, STATUSES.length - 1)],
    });
  }
  plan.push({ type: "Recon break", status: "resolved" });
  plan.push({ type: "JE query", status: "resolved" });

  plan.forEach((p, i) => {
    const seq = String(100 + i * 3 + rng.int(0, 2)).padStart(4, "0");
    const isIc = p.type === "IC mismatch";
    const icPair = MISMATCH_QUEUE[i % MISMATCH_QUEUE.length];
    const recon = reconBreaks[i % reconBreaks.length];
    const entityId = isIc ? icPair.fromEntityId : recon.entityId;
    const amount = isIc
      ? Math.abs(icPair.differenceUSD)
      : Math.abs(recon.varianceUSD) || rng.amount(8_000, 740_000);
    const external = p.type === "GR/IR" || p.type === "JE query";
    const agentId = TYPE_AGENT[p.type];

    out.push({
      id: `CASE-2026-06-${seq}`,
      type: p.type,
      linkedExceptionId: isIc ? icPair.id : recon.refId,
      entityId,
      counterpartyEntityId: isIc ? icPair.toEntityId : undefined,
      counterparty: external
        ? VENDORS[i % VENDORS.length]
        : isIc
        ? `${icPair.toEntityId} treasury`
        : "Internal — GL team",
      amountUSD: amount,
      channels: TYPE_CHANNELS[p.type],
      status: p.status,
      ageDays: rng.int(1, 18),
      ownerId: owners[i % owners.length].id,
      agentId,
      diagnosis: `${agentId} diagnosed a ${p.type.toLowerCase()} on ${entityId} of USD ${Math.round(amount).toLocaleString()} requiring counterparty confirmation.`,
      suggestedResolution:
        "Confirm the disputed figure with the counterparty, post the adjustment and clear the exception before close.",
      confidence: rng.range(0.62, 0.92),
      sourceRef: isIc ? icPair.sourceRef : recon.sourceRef,
      thread: [
        {
          id: `${seq}-1`,
          author: `${agentId}`,
          authorType: "Agent",
          channel: "Internal note",
          timeLabel: "Today 8:1" + (i % 9) + " AM",
          direction: "inbound",
          body: `Opened from ${isIc ? icPair.id : recon.refId}. ${p.type} of USD ${Math.round(amount).toLocaleString()} on ${entityId}. Draft prepared for review.`,
        },
      ],
      decisionLog: [
        { timeLabel: "Today 8:1" + (i % 9) + " AM", actor: agentId, action: "Case opened", detail: `Linked to ${isIc ? icPair.id : recon.refId}` },
      ],
    });
  });
  return out;
}

export const CASES: ResolutionCase[] = [
  DEMO_AWAITING,
  DEMO_RESOLVED,
  ...buildGenerated(),
];

export const caseById = Object.fromEntries(CASES.map((c) => [c.id, c]));

export const RESOLUTION_STATS = {
  total: CASES.length,
  open: CASES.filter((c) => c.status !== "resolved").length,
  awaitingVendor: CASES.filter((c) => c.status === "awaiting-vendor").length,
  resolved: CASES.filter((c) => c.status === "resolved").length,
  escalated: CASES.filter((c) => c.status === "escalated").length,
};

export const DEMO_AWAITING_ID = DEMO_AWAITING.id;
export const DEMO_RESOLVED_ID = DEMO_RESOLVED.id;
