// ============================================================================
// LedgerAlpha — Typed domain entities (spec A6)
// Continental Group · autonomous Record-to-Report platform
// ============================================================================

export type CurrencyCode = "USD" | "EUR" | "GBP";

// Functional currencies used by legal entities (A2)
export type FunctionalCurrency =
  | "AED"
  | "SGD"
  | "INR"
  | "USD"
  | "GBP"
  | "EUR"
  | "BRL";

export type ErpSystem = "SAP S/4HANA" | "Oracle Fusion" | "D365";

export type GaapLayer = "IFRS" | "US GAAP" | "Local GAAP";

export type CloseStatus =
  | "not-started"
  | "in-progress"
  | "blocked"
  | "review"
  | "certified";

// ----------------------------------------------------------------------------
// Organization
// ----------------------------------------------------------------------------

export type SegmentCode = "CPL" | "CEP" | "CIN" | "CMT" | "CCN" | "CRE";

export interface Segment {
  code: SegmentCode;
  name: string;
  entityCount: number;
  closeProgress: number; // 0..1
  daysToClose: number;
  openExceptions: number;
}

export interface LegalEntity {
  id: string; // e.g. CG-CPL-AE-01
  name: string;
  segment: SegmentCode;
  country: string;
  countryCode: string;
  functionalCcy: FunctionalCurrency;
  erp: ErpSystem;
  erpInstance: string;
  gaap: GaapLayer;
  closeStatus: CloseStatus;
  controller: string; // person id
}

// ----------------------------------------------------------------------------
// People & Roles
// ----------------------------------------------------------------------------

export type AppRole =
  | "GL Accountant"
  | "Intercompany"
  | "Consolidation"
  | "Financial Reporting Manager"
  | "Tax Director"
  | "Internal Audit"
  | "External Auditor";

export interface Person {
  id: string;
  name: string;
  title: string;
  segment?: SegmentCode;
  role: AppRole;
  external?: boolean;
  org?: string;
}

// ----------------------------------------------------------------------------
// Agents (A2 / A6)
// ----------------------------------------------------------------------------

export type AgentMaturity = "Production" | "Piloting" | "Early";

export type AgentModel = "SLM fine-tune" | "Claude fallback";

export interface Agent {
  id: string; // RX-01
  name: string; // Reconciler
  fullName: string; // RX-01 Reconciler
  domain: string; // Reconciliation
  maturity: AgentMaturity;
  model: AgentModel;
  confidenceAvg: number; // 0..1
  actionsToday: number;
  humanOverrideRate: number; // 0..1
  scope: string;
  status: "active" | "idle" | "paused";
}

export type AgentActionType =
  | "reconciliation"
  | "journal"
  | "ic-match"
  | "fx-translation"
  | "accrual"
  | "variance"
  | "consolidation"
  | "disclosure"
  | "tax";

export type AgentActionOutcome =
  | "auto-applied"
  | "proposed"
  | "escalated"
  | "overridden"
  | "rejected";

export interface AgentAction {
  id: string;
  agentId: string;
  type: AgentActionType;
  entityId: string;
  summary: string;
  confidence: number; // 0..1
  outcome: AgentActionOutcome;
  amountUSD?: number;
  timestamp: string; // ISO
  timeLabel: string; // "9:47 AM"
  reviewer?: string; // person id
  sourceRef: string; // trace-to-source ref
}

// ----------------------------------------------------------------------------
// Close tasks (A6)
// ----------------------------------------------------------------------------

export type TaskSeverity = "low" | "medium" | "high" | "critical";
export type TaskOwnerType = "agent" | "human";

export interface CloseTask {
  id: string;
  title: string;
  process: string; // e.g. "Bank Reconciliation"
  phase: string; // close phase letter A–L
  entityId: string;
  segment: SegmentCode;
  workday: number; // WD target
  status: CloseStatus;
  ownerType: TaskOwnerType;
  ownerId: string; // agent id or person id
  severity: TaskSeverity;
  dueLabel: string; // "WD+3 · 11:00 AM"
  automated: boolean;
  confidence?: number;
  blockedReason?: string;
}

// ----------------------------------------------------------------------------
// Journal entries (A6)
// ----------------------------------------------------------------------------

export type JeStatus = "posted" | "pending" | "review" | "rejected" | "draft";
export type JeSource = "agent" | "manual" | "recurring" | "interface";
export type JeType =
  | "Recurring"
  | "Accrual"
  | "Manual"
  | "Reclass"
  | "Topside";

export interface JournalEntry {
  id: string; // internal unique id (routing) JE-FY26-P06-000123
  refId: string; // human-facing JE-2026-06-CEP-04417
  description: string;
  entityId: string;
  amountFunctional: number;
  functionalCcy: FunctionalCurrency;
  amountUSD: number;
  source: JeSource;
  jeType: JeType;
  agentId?: string;
  preparer: string; // person id or agent id
  status: JeStatus;
  confidence?: number;
  postedLabel: string; // "Wed 10 Jun 11:08 AM"
  account: string;
  sourceRef: string;
}

// ----------------------------------------------------------------------------
// Reconciliations (A6)
// ----------------------------------------------------------------------------

export type ReconStatus =
  | "auto-certified"
  | "pending-review"
  | "exception"
  | "escalated"
  | "certified";

export type ReconRiskTier = "Low" | "Medium" | "High";

export interface Reconciliation {
  id: string; // internal unique id (routing) REC-FY26-P06-00001
  refId: string; // human-facing ref REC-211000-CG-CPL-AE-01
  account: string;
  accountCode: string; // 2110
  accountType: string; // Bank / GL / Suspense / Intercompany
  entityId: string;
  glBalanceUSD: number;
  subledgerBalanceUSD: number;
  varianceUSD: number;
  status: ReconStatus;
  riskTier: ReconRiskTier;
  oldestItemDays: number;
  agentId?: string;
  confidence?: number;
  preparer: string;
  reviewer?: string;
  agedItems: number;
  updatedLabel: string;
  sourceRef: string;
}

// ----------------------------------------------------------------------------
// Intercompany (A6)
// ----------------------------------------------------------------------------

export type IcStatus = "matched" | "mismatch" | "in-transit" | "disputed";
export type IcBreakReason = "Rate" | "Date" | "Account" | "Missing entry";

export interface IntercompanyPair {
  id: string; // IC-...
  fromEntityId: string;
  toEntityId: string;
  category: string; // Loan / Services / Goods / Royalty / Dividend
  amountFromUSD: number;
  amountToUSD: number;
  differenceUSD: number;
  status: IcStatus;
  breakReason?: IcBreakReason;
  agentId?: string;
  confidence?: number;
  ageDays: number;
  owner: string;
  updatedLabel: string;
  sourceRef: string;
}

// ----------------------------------------------------------------------------
// Disclosures (A6)
// ----------------------------------------------------------------------------

export type DisclosureStatus =
  | "drafted"
  | "in-review"
  | "tagged"
  | "approved"
  | "not-started";

export interface DisclosureItem {
  id: string;
  title: string;
  standard: string; // IFRS / IAS reference
  framework: string; // ESRS / IFRS / Local
  status: DisclosureStatus;
  agentId?: string;
  confidence?: number;
  owner: string;
  tags: number; // XBRL tags applied
  updatedLabel: string;
  sourceRef: string;
}

// ----------------------------------------------------------------------------
// FX rates (A1)
// ----------------------------------------------------------------------------

export interface FxRate {
  pair: string; // USD/EUR
  mid: number;
}
