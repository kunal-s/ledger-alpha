// Model Hub — the two-tier strategy: per-segment SLM fine-tunes (self-hosted
// in VPC) with a frontier Claude fallback on Amazon Bedrock.
import { SEGMENTS } from "@/data/entities";
import { AGENTS } from "@/data/agents";
import { makeRng } from "@/data/rng";

const rng = makeRng(0x7010);

export type DeploymentLocus = "VPC" | "Bedrock private";

export interface SlmModel {
  id: string;
  name: string;
  base: string;
  segment: string;
  segmentName: string;
  version: string;
  params: string;
  evalAccuracy: number; // 0..1
  requestsToday: number;
  p50LatencyMs: number;
  deployment: DeploymentLocus;
  status: "active" | "canary" | "training";
}

const BASE = "Ledger-SLM-Base-8B";

export const SLM_MODELS: SlmModel[] = SEGMENTS.map((s, i) => ({
  id: `slm-${s.code.toLowerCase()}`,
  name: `Ledger-SLM-${s.code}`,
  base: BASE,
  segment: s.code,
  segmentName: s.name,
  version: `v2.${4 + (i % 3)}`,
  params: "8B",
  evalAccuracy: rng.range(0.93, 0.985),
  requestsToday: rng.int(1800, 14200),
  p50LatencyMs: rng.int(180, 540),
  deployment: "VPC",
  status: i === 5 ? "canary" : "active",
}));

export interface FallbackModel {
  id: string;
  name: string;
  modelId: string;
  role: string;
  contextK: number;
  requestsToday: number;
  deployment: DeploymentLocus;
}

// Frontier fallback — Claude on Amazon Bedrock (PrivateLink).
export const FALLBACK_MODELS: FallbackModel[] = [
  {
    id: "fb-sonnet",
    name: "Claude Sonnet 4.6",
    modelId: "anthropic.claude-sonnet-4-6",
    role: "Default escalation — drafting, narrative, judgement",
    contextK: 200,
    requestsToday: 2140,
    deployment: "Bedrock private",
  },
  {
    id: "fb-opus",
    name: "Claude Opus 4.8",
    modelId: "anthropic.claude-opus-4-8",
    role: "Hardest cases — novel treatments, multi-step reasoning",
    contextK: 1000,
    requestsToday: 388,
    deployment: "Bedrock private",
  },
];

export const ROUTING = {
  threshold: 0.85,
  rule: "Route ≥ 0.85 confidence to the segment SLM; escalate anything below to Claude on Bedrock.",
  slmRequestsToday: SLM_MODELS.reduce((s, m) => s + m.requestsToday, 0),
  fallbackRequestsToday: FALLBACK_MODELS.reduce((s, m) => s + m.requestsToday, 0),
  get total() {
    return this.slmRequestsToday + this.fallbackRequestsToday;
  },
  get slmShare() {
    return this.slmRequestsToday / this.total;
  },
  get escalatedShare() {
    return this.fallbackRequestsToday / this.total;
  },
};

// Which tier each agent runs on (from the seeded fleet).
export const AGENT_TIERS = AGENTS.map((a) => ({
  id: a.id,
  name: a.fullName,
  tier: a.model === "SLM fine-tune" ? ("SLM" as const) : ("Claude" as const),
  maturity: a.maturity,
  confidenceAvg: a.confidenceAvg,
}));

export const MODEL_STATS = {
  slmCount: SLM_MODELS.length,
  fallbackCount: FALLBACK_MODELS.length,
  avgEval: SLM_MODELS.reduce((s, m) => s + m.evalAccuracy, 0) / SLM_MODELS.length,
  onSlm: AGENT_TIERS.filter((a) => a.tier === "SLM").length,
  onClaude: AGENT_TIERS.filter((a) => a.tier === "Claude").length,
};
