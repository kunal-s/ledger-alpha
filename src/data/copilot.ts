// Ask LedgerAlpha copilot — seeded transcript + resolver. Every answer is
// grounded on the REAL seed data (Unified Data Layer + Knowledge Layer) and
// carries citations, a model-route badge (SLM vs Claude) and — where relevant —
// an approval-gated proposed action. Nothing here auto-executes.
import { IC_PAIRS } from "@/data/intercompany";
import { DEMO_CEP_ACCRUAL_DRAFT } from "@/data/journals";
import { CONTROL_ACTIONS } from "@/data/controlPlane";
import { entitiesById } from "@/data/entities";
import { DEMO_AWAITING_ID } from "@/data/resolution";
import { compactNumber } from "@/lib/format";

// ----------------------------------------------------------------------------
// Shapes
// ----------------------------------------------------------------------------
export type CopilotRoute = "SLM" | "Claude";

export interface RouteInfo {
  route: CopilotRoute;
  /** Model that served the turn (real Model Hub naming). */
  model: string;
  /** Where it ran. */
  locus: string;
  /** Why the router chose this tier. */
  reason: string;
}

export type CitationKind =
  | "recon"
  | "je"
  | "ic"
  | "policy"
  | "case"
  | "control"
  | "entity"
  | "collection";

export interface Citation {
  kind: CitationKind;
  label: string;
  /** In-app route the citation deep-links to (TraceToSource). */
  to?: string;
  /** Source-system ref when there is no in-app detail page. */
  sourceRef?: string;
  /** Lineage figure id for trace-to-source. */
  figureId?: string;
}

export interface ResultColumn {
  key: string;
  label: string;
  align?: "left" | "right";
  kind?: "text" | "money" | "conf";
}

export interface ResultRow {
  cells: Record<string, string | number>;
  to?: string;
}

export interface ResultTable {
  columns: ResultColumn[];
  rows: ResultRow[];
  caption?: string;
}

export type ProposedActionKind = "draft-je" | "open-case" | "escalate";

export interface ProposedAction {
  kind: ProposedActionKind;
  title: string;
  detail: string;
  cta: string;
  /** Approval surface the action routes into (four-eyes). */
  to?: string;
  /** Control Plane reference written when proposed. */
  controlRef: string;
}

export interface UserTurn {
  id: string;
  role: "user";
  text: string;
}

export interface RetrievalStep {
  label: string;
  detail?: string;
}

export interface AssistantTurn {
  id: string;
  role: "assistant";
  paragraphs: string[];
  route: RouteInfo;
  confidence: number;
  citations: Citation[];
  table?: ResultTable;
  action?: ProposedAction;
  // ---- streaming state (undefined on seeded/finished turns = fully shown) ----
  /** The retrieval trace the RAG engine works through before answering. */
  steps?: RetrievalStep[];
  /** How many retrieval steps are revealed so far. */
  revealedSteps?: number;
  /** Whether the grounded answer has started streaming in. */
  answered?: boolean;
  /** How many answer paragraphs are revealed so far. */
  revealedParagraphs?: number;
}

export type CopilotTurn = UserTurn | AssistantTurn;

// ----------------------------------------------------------------------------
// Deterministic ids (no Date/random — keeps the demo reproducible)
// ----------------------------------------------------------------------------
let turnSeq = 1;
export function nextTurnId(): string {
  return `t-${turnSeq++}`;
}

// ----------------------------------------------------------------------------
// Real-data anchors
// ----------------------------------------------------------------------------
const IC_RATE_BREAKS = IC_PAIRS.filter(
  (p) => p.differenceUSD >= 1_000_000 && p.breakReason === "Rate"
).sort((a, b) => b.differenceUSD - a.differenceUSD);

const TX_CEP = CONTROL_ACTIONS.filter(
  (a) => a.agentId === "TX-01" && a.entityId.startsWith("CG-CEP")
).sort((a, b) => b.materialityUSD - a.materialityUSD);

const TX_CEP_EXPOSURE = TX_CEP.reduce((s, a) => s + a.materialityUSD, 0);
const TX_CEP_TOP = TX_CEP[0];

const CEP_ACCRUAL_ENTITY =
  entitiesById[DEMO_CEP_ACCRUAL_DRAFT.entityId]?.name ??
  DEMO_CEP_ACCRUAL_DRAFT.entityId;

// ----------------------------------------------------------------------------
// Suggested prompts (chips)
// ----------------------------------------------------------------------------
export const SUGGESTED_PROMPTS: string[] = [
  "Why is REC-192000-CG-CIN-IN-02 aged 14 days?",
  "Show all IC breaks over USD 1M caused by a rate difference.",
  "Draft the accrual for the CEP power-capacity charge this period.",
  "What's our Pillar Two top-up exposure in CEP?",
];

// ----------------------------------------------------------------------------
// Worked answers — built fresh each call so re-asking appends a new turn
// ----------------------------------------------------------------------------
function answerAgedRecon(): AssistantTurn {
  return {
    id: nextTurnId(),
    role: "assistant",
    route: {
      route: "SLM",
      model: "Ledger-SLM-CIN",
      locus: "VPC",
      reason:
        "Bounded lookup over the canonical model — served in-VPC by the CIN segment SLM (confidence ≥ 0.85).",
    },
    confidence: 0.91,
    paragraphs: [
      "REC-192000-CG-CIN-IN-02 is the GR/IR Clearing (1920) reconciliation for Continental Build India Pvt Ltd. One open item is driving its age: a goods receipt on PO 4471 booked at 84.62 INR/USD against a vendor remittance implying 84.10, leaving a residual USD 318.4K that can't clear until the applied rate is confirmed.",
      "AC-02 opened a vendor case and drafted a query to Bharat Industrial Supplies; the item has stayed open while that confirmation is outstanding, which is what puts it at 14 days. There's no GL-to-sub-ledger integrity issue — it's a single unconfirmed FX rate on one PO, sitting just inside tolerance.",
    ],
    citations: [
      {
        kind: "recon",
        label: "GR/IR break · PO 4471",
        sourceRef: "S4P-IN1·GRIR·PO4471",
      },
      {
        kind: "case",
        label: `Vendor case · ${DEMO_AWAITING_ID}`,
        to: `/resolution/${DEMO_AWAITING_ID}`,
      },
      {
        kind: "policy",
        label: "GAP-04 Account Reconciliation",
        to: "/knowledge",
      },
    ],
  };
}

function answerIcRateBreaks(): AssistantTurn {
  const top = IC_RATE_BREAKS[0];
  return {
    id: nextTurnId(),
    role: "assistant",
    route: {
      route: "SLM",
      model: "Ledger-SLM-Base-8B",
      locus: "VPC",
      reason:
        "Structured filter across the intercompany ledger — answered by the base SLM in-VPC.",
    },
    confidence: 0.96,
    paragraphs: [
      `${IC_RATE_BREAKS.length} intercompany pairs carry a rate-driven break above USD 1M this period. IC-03 Matchbook has triaged all of them; each sits below its auto-clear confidence, so they're queued for review rather than cleared. The largest is ${top.fromEntityId} → ${top.toEntityId} at USD ${compactNumber(
        top.differenceUSD
      )}.`,
    ],
    citations: [
      {
        kind: "policy",
        label: "GAP-07 Intercompany Matching",
        to: "/knowledge",
      },
      { kind: "ic", label: "Open in Intercompany", to: "/intercompany" },
    ],
    table: {
      caption: `${IC_RATE_BREAKS.length} rate breaks · over USD 1M`,
      columns: [
        { key: "pair", label: "Pair", kind: "text" },
        { key: "route", label: "From → To", kind: "text" },
        { key: "category", label: "Category", kind: "text" },
        { key: "diff", label: "Rate difference", align: "right", kind: "money" },
        { key: "conf", label: "Conf", align: "right", kind: "conf" },
      ],
      rows: IC_RATE_BREAKS.map((p) => ({
        to: `/intercompany/${p.id}`,
        cells: {
          pair: p.id,
          route: `${p.fromEntityId} → ${p.toEntityId}`,
          category: p.category,
          diff: p.differenceUSD,
          conf: p.confidence ?? 0,
        },
      })),
    },
  };
}

function answerCepAccrual(): AssistantTurn {
  const je = DEMO_CEP_ACCRUAL_DRAFT;
  return {
    id: nextTurnId(),
    role: "assistant",
    route: {
      route: "Claude",
      model: "Claude Sonnet 4.6",
      locus: "Bedrock private",
      reason:
        "Open-ended drafting from policy + run-rate — escalated to Claude on Bedrock (below the SLM auto-handle threshold).",
    },
    confidence: 0.88,
    paragraphs: [
      `I've drafted the P06 power-capacity accrual for CEP. From the open PPA tariff schedule for ${CEP_ACCRUAL_ENTITY} (${je.entityId}) and the prior-period run-rate, the estimate is AED ${compactNumber(
        je.amountFunctional
      )} (≈ USD ${compactNumber(
        je.amountUSD
      )}), posting to 2110 · Accrued Liabilities with a reversing entry next period under GAP-09.`,
      "Because it's above the USD 250K materiality threshold it needs four-eyes sign-off, so I've staged it as a draft — it is not posted. Open the draft to review the balanced lines and evidence, then approve or reject.",
    ],
    citations: [
      { kind: "je", label: `${je.refId} (draft)`, to: `/journals/${je.id}` },
      { kind: "policy", label: "GAP-09 Accruals & Estimates", to: "/knowledge" },
      {
        kind: "entity",
        label: je.entityId,
        to: `/consolidation/entity/${je.entityId}`,
      },
    ],
    action: {
      kind: "draft-je",
      title: "Draft accrual JE · Power-capacity charge",
      detail: `AED ${compactNumber(je.amountFunctional)} (≈ USD ${compactNumber(
        je.amountUSD
      )}) · ${je.entityId} · AC-02 · routes to four-eyes approval`,
      cta: "Open draft journal",
      to: `/journals/${je.id}`,
      controlRef: "RUN-AC02-PROPOSED",
    },
  };
}

function answerPillarTwo(): AssistantTurn {
  return {
    id: nextTurnId(),
    role: "assistant",
    route: {
      route: "Claude",
      model: "Claude Opus 4.8",
      locus: "Bedrock private · 1M ctx",
      reason:
        "Novel multi-step tax reasoning over restricted sources — escalated to Claude Opus on Bedrock.",
    },
    confidence: 0.83,
    paragraphs: [
      `Across CEP's in-scope constituent entities, TX-01 Provision has computed a Pillar Two top-up exposure of ≈ USD ${compactNumber(
        TX_CEP_EXPOSURE
      )} for P06, spread over ${TX_CEP.length} entities. The driver is the segment's low-tax jurisdictions — Saudi and UAE entities sit below the 15% GloBE effective rate, so a top-up is required to reach the minimum.`,
      TX_CEP_TOP
        ? `TX-01 reasons over the Tax Rulings & Pillar Two collection (kb-tax, Restricted) plus the IFRS/ESRS standards library, applying GAP-24 and the IAS 12 Pillar Two amendment. The largest single draft is USD ${compactNumber(
            TX_CEP_TOP.materialityUSD
          )} on ${TX_CEP_TOP.entityId}. Every top-up is a proposed draft routed to the Tax Director for four-eyes approval — nothing posts autonomously.`
        : "TX-01 reasons over the Tax Rulings & Pillar Two collection (kb-tax, Restricted) plus the IFRS/ESRS standards library, applying GAP-24 and the IAS 12 Pillar Two amendment. Every top-up is a proposed draft routed to the Tax Director for four-eyes approval.",
    ],
    citations: [
      {
        kind: "collection",
        label: "kb-tax · Tax Rulings & Pillar Two",
        to: "/knowledge",
      },
      ...(TX_CEP_TOP
        ? [
            {
              kind: "control" as const,
              label: `TX-01 top-up · ${TX_CEP_TOP.entityId}`,
              to: `/control/action/${TX_CEP_TOP.id}`,
            },
          ]
        : []),
      { kind: "policy", label: "GAP-24 Tax / Pillar Two", to: "/knowledge" },
    ],
  };
}

function answerGrounded(question: string): AssistantTurn {
  return {
    id: nextTurnId(),
    role: "assistant",
    route: {
      route: "SLM",
      model: "Ledger-SLM-Base-8B",
      locus: "VPC",
      reason:
        "Routed to the base SLM in-VPC; escalates to Claude on Bedrock for open-ended reasoning.",
    },
    confidence: 0.82,
    paragraphs: [
      "I answer over the Unified Data Layer and the governed Knowledge Layer — reconciliations, journals, intercompany, the control plane and the accounting manual — and every answer is cited back to its source. I couldn't map that to a specific golden-source record just now.",
      "Try one of the suggested prompts, or ask about a specific reconciliation, journal, intercompany pair, entity or policy and I'll trace it to source.",
    ],
    citations: [
      { kind: "collection", label: "Knowledge Layer", to: "/knowledge" },
      { kind: "entity", label: "Unified Data Layer", to: "/data" },
    ],
  };
}

// ----------------------------------------------------------------------------
// Retrieval trace — what the RAG engine works through before it answers.
// Derived from the answer's real route + citations so the trace is specific.
// ----------------------------------------------------------------------------
const DATA_KINDS: CitationKind[] = ["recon", "je", "ic", "control", "entity"];
const KB_KINDS: CitationKind[] = ["policy", "collection", "case"];

export function retrievalStepsFor(turn: AssistantTurn): RetrievalStep[] {
  const steps: RetrievalStep[] = [
    {
      label:
        turn.route.route === "SLM"
          ? "Routing to in-VPC segment SLM"
          : "Routing to Claude on Bedrock",
      detail: turn.route.model,
    },
  ];

  const dataCites = turn.citations.filter((c) => DATA_KINDS.includes(c.kind));
  if (dataCites.length || turn.table) {
    steps.push({
      label: "Retrieving from Unified Data Layer",
      detail: turn.table
        ? `${turn.table.rows.length} records matched`
        : dataCites[0]?.label,
    });
  }

  const kbCites = turn.citations.filter((c) => KB_KINDS.includes(c.kind));
  if (kbCites.length) {
    steps.push({
      label: "Searching Knowledge Layer",
      detail: kbCites[0]?.label,
    });
  }

  const n = turn.citations.length;
  steps.push({
    label: "Grounding & citing sources",
    detail: `${n} citation${n === 1 ? "" : "s"}`,
  });
  return steps;
}

// ----------------------------------------------------------------------------
// Resolver — maps a question to a grounded answer
// ----------------------------------------------------------------------------
export function answerFor(question: string): AssistantTurn {
  const q = question.toLowerCase();
  if (q.includes("pillar two") || q.includes("top-up") || q.includes("topup")) {
    return answerPillarTwo();
  }
  if (q.includes("accrual") && (q.includes("cep") || q.includes("power"))) {
    return answerCepAccrual();
  }
  if (
    q.includes("ic break") ||
    q.includes("intercompany") ||
    (q.includes("rate") && (q.includes("1m") || q.includes("million") || q.includes("break")))
  ) {
    return answerIcRateBreaks();
  }
  if (
    q.includes("aged") ||
    q.includes("rec-192000") ||
    q.includes("gr/ir") ||
    q.includes("grir")
  ) {
    return answerAgedRecon();
  }
  return answerGrounded(question);
}

// ----------------------------------------------------------------------------
// Seeded transcript — the four worked conversations, pre-loaded
// ----------------------------------------------------------------------------
function userTurn(text: string): UserTurn {
  return { id: nextTurnId(), role: "user", text };
}

export function buildSeedTranscript(): CopilotTurn[] {
  return [
    userTurn(SUGGESTED_PROMPTS[0]),
    answerAgedRecon(),
    userTurn(SUGGESTED_PROMPTS[1]),
    answerIcRateBreaks(),
    userTurn(SUGGESTED_PROMPTS[2]),
    answerCepAccrual(),
    userTurn(SUGGESTED_PROMPTS[3]),
    answerPillarTwo(),
  ];
}
