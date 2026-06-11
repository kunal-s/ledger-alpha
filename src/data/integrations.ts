// Integrations — source/system connectors exposed to the agent fleet as an
// MCP tool surface, with health and sync status.
import { makeRng } from "@/data/rng";

const rng = makeRng(0xb110);

export type ConnectorHealth = "healthy" | "degraded" | "down";

export interface McpTool {
  name: string;
  kind: "read" | "write";
  desc: string;
}

export interface SyncRun {
  label: string;
  records: number;
  status: "ok" | "warn" | "failed";
  durationMs: number;
}

export interface Connector {
  id: string;
  name: string;
  vendor: string;
  category: string;
  health: ConnectorHealth;
  instances: number;
  direction: "inbound" | "bidirectional";
  lastSync: string;
  cadence: string;
  recordsToday: number;
  tools: McpTool[];
}

interface Def {
  id: string;
  name: string;
  vendor: string;
  category: string;
  health: ConnectorHealth;
  instances: number;
  direction: "inbound" | "bidirectional";
  cadence: string;
  tools: McpTool[];
}

const DEFS: Def[] = [
  {
    id: "sap-s4",
    name: "SAP S/4HANA",
    vendor: "SAP",
    category: "ERP",
    health: "healthy",
    instances: 9,
    direction: "bidirectional",
    cadence: "Real-time (CDC)",
    tools: [
      { name: "query_trial_balance", kind: "read", desc: "Read GL trial balance by entity/period" },
      { name: "read_bkpf", kind: "read", desc: "Read journal headers/line items (BKPF/BSEG)" },
      { name: "query_open_items", kind: "read", desc: "Open AR/AP items for reconciliation" },
      { name: "post_journal", kind: "write", desc: "Post a balanced journal entry" },
    ],
  },
  {
    id: "oracle-fusion",
    name: "Oracle Fusion",
    vendor: "Oracle",
    category: "ERP",
    health: "healthy",
    instances: 2,
    direction: "bidirectional",
    cadence: "Every 15 min",
    tools: [
      { name: "query_gl", kind: "read", desc: "Read general-ledger balances" },
      { name: "read_subledger", kind: "read", desc: "Sub-ledger detail" },
      { name: "post_journal", kind: "write", desc: "Post a journal entry" },
    ],
  },
  {
    id: "d365",
    name: "Dynamics 365",
    vendor: "Microsoft",
    category: "ERP",
    health: "healthy",
    instances: 1,
    direction: "bidirectional",
    cadence: "Every 15 min",
    tools: [
      { name: "query_ledger", kind: "read", desc: "Read ledger balances" },
      { name: "post_journal", kind: "write", desc: "Post a journal entry" },
    ],
  },
  {
    id: "blackline",
    name: "BlackLine",
    vendor: "BlackLine",
    category: "Reconciliation",
    health: "healthy",
    instances: 1,
    direction: "bidirectional",
    cadence: "Hourly",
    tools: [
      { name: "read_recon", kind: "read", desc: "Read account reconciliations" },
      { name: "list_exceptions", kind: "read", desc: "List reconciliation exceptions" },
      { name: "certify_account", kind: "write", desc: "Certify a reconciled account" },
    ],
  },
  {
    id: "workiva",
    name: "Workiva",
    vendor: "Workiva",
    category: "Disclosure & Reporting",
    health: "healthy",
    instances: 1,
    direction: "bidirectional",
    cadence: "On demand",
    tools: [
      { name: "read_filing", kind: "read", desc: "Read filing documents/sections" },
      { name: "apply_tag", kind: "write", desc: "Apply an iXBRL tag" },
      { name: "export_ixbrl", kind: "write", desc: "Export tagged iXBRL package" },
    ],
  },
  {
    id: "onestream",
    name: "OneStream",
    vendor: "OneStream",
    category: "Consolidation",
    health: "degraded",
    instances: 1,
    direction: "bidirectional",
    cadence: "Hourly",
    tools: [
      { name: "read_cube", kind: "read", desc: "Read consolidation cube data" },
      { name: "post_elimination", kind: "write", desc: "Post an elimination entry" },
      { name: "run_consolidation", kind: "write", desc: "Trigger a consolidation run" },
    ],
  },
  {
    id: "kyriba",
    name: "Kyriba",
    vendor: "Kyriba",
    category: "Treasury",
    health: "healthy",
    instances: 1,
    direction: "inbound",
    cadence: "Every 30 min",
    tools: [
      { name: "read_bank_statement", kind: "read", desc: "Read bank statements (MT940/BAI2)" },
      { name: "read_cash_position", kind: "read", desc: "Group cash position" },
      { name: "read_fx_rates", kind: "read", desc: "Treasury FX rate feed" },
    ],
  },
  {
    id: "onesource",
    name: "ONESOURCE",
    vendor: "Thomson Reuters",
    category: "Tax",
    health: "healthy",
    instances: 1,
    direction: "bidirectional",
    cadence: "On demand",
    tools: [
      { name: "compute_provision", kind: "write", desc: "Compute tax provision" },
      { name: "read_pillar_two", kind: "read", desc: "Pillar Two / GloBE data" },
      { name: "read_tax_rates", kind: "read", desc: "Statutory tax-rate library" },
    ],
  },
  {
    id: "auditboard",
    name: "AuditBoard",
    vendor: "AuditBoard",
    category: "Audit & Controls",
    health: "healthy",
    instances: 1,
    direction: "bidirectional",
    cadence: "Hourly",
    tools: [
      { name: "read_pbc", kind: "read", desc: "Read PBC request list" },
      { name: "read_controls", kind: "read", desc: "Control library & test status" },
      { name: "push_evidence", kind: "write", desc: "Push evidence to the audit room" },
    ],
  },
  {
    id: "servicenow",
    name: "ServiceNow",
    vendor: "ServiceNow",
    category: "ITSM",
    health: "healthy",
    instances: 1,
    direction: "bidirectional",
    cadence: "Real-time",
    tools: [
      { name: "create_ticket", kind: "write", desc: "Raise an incident/change ticket" },
      { name: "read_change", kind: "read", desc: "Read change records" },
      { name: "read_incident", kind: "read", desc: "Read incident records" },
    ],
  },
];

export const CONNECTORS: Connector[] = DEFS.map((d) => ({
  ...d,
  lastSync:
    d.health === "degraded" ? "Wed 10 Jun 11:42 PM" : `Today ${rng.int(6, 9)}:${String(rng.int(10, 59)).padStart(2, "0")} AM`,
  recordsToday: d.health === "degraded" ? rng.int(200, 1800) : rng.int(4200, 184000),
}));

export const connectorById = Object.fromEntries(
  CONNECTORS.map((c) => [c.id, c])
);

export function getSyncRuns(id: string): SyncRun[] {
  const c = connectorById[id];
  if (!c) return [];
  const r = makeRng(0xc110 + id.split("").reduce((s, x) => s + x.charCodeAt(0), 0));
  const labels = ["Today 8:02 AM", "Today 7:31 AM", "Today 7:00 AM", "Today 6:30 AM", "Wed 10 Jun 11:42 PM"];
  return labels.map((label, i) => ({
    label,
    records: r.int(800, 24000),
    status:
      c.health === "degraded" && i === 0 ? "warn" : r.chance(0.06) ? "failed" : "ok",
    durationMs: r.int(420, 8400),
  }));
}

export const INTEGRATION_STATS = {
  total: CONNECTORS.length,
  healthy: CONNECTORS.filter((c) => c.health === "healthy").length,
  degraded: CONNECTORS.filter((c) => c.health === "degraded").length,
  tools: CONNECTORS.reduce((s, c) => s + c.tools.length, 0),
  writeTools: CONNECTORS.reduce(
    (s, c) => s + c.tools.filter((t) => t.kind === "write").length,
    0
  ),
};
