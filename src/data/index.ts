// ============================================================================
// LedgerAlpha seeded world (A2) + realism anchors (A4) — standing data layer.
// Import from "@/data" everywhere. In-memory only; resets on reload.
// ============================================================================

export * from "@/data/people";
export * from "@/data/agents";
export * from "@/data/entities";
export * from "@/data/reconciliations";
export * from "@/data/journals";
export * from "@/data/intercompany";
export * from "@/data/tasks";
export * from "@/data/agentActions";
export * from "@/data/disclosures";

import { RECON_STATS } from "@/data/reconciliations";
import { JE_STATS } from "@/data/journals";
import { IC_STATS } from "@/data/intercompany";
import { TASK_STATS } from "@/data/tasks";
import { AGENT_ACTION_STATS } from "@/data/agentActions";

// ----------------------------------------------------------------------------
// Vital signs (context strip, A5). Anchored to A4 figures; a few derive from
// the generated populations so the demo stays internally consistent.
// ----------------------------------------------------------------------------
export const VITAL_SIGNS = {
  daysToClose: 5.8,
  daysToCloseTarget: 4.5,
  autoCertifiedPct: 73.4, // RECON_STATS.autoCertRate anchors here
  jesAutomatedPct: 91.7, // JE_STATS.automatedRate anchors here
  openExceptions: 47,
  agentActionsToday: AGENT_ACTION_STATS.today, // 3,284
  icMismatchPct: 12.3,
};

// Cross-checks (used by Command Center etc. so figures reconcile).
export const DERIVED = {
  reconAutoCertRate: RECON_STATS.autoCertRate,
  jeAutomatedRate: JE_STATS.automatedRate,
  icMismatchRate: IC_STATS.mismatchRate,
  tasksBlocked: TASK_STATS.blocked,
};
