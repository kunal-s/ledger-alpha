// Unified Data Layer — source instances, harmonization stats and drift items.
// Deterministic; the "golden source" the agents act on.
import type { ErpSystem, TaskSeverity } from "@/types";
import { ERP_SYSTEMS } from "@/data/pools";
import { ENTITIES } from "@/data/entities";
import { makeRng } from "@/data/rng";

const rng = makeRng(0xda7a);

export interface SourceInstance {
  id: string; // S4P-EU1
  erp: ErpSystem;
  short: "SAP" | "ORA" | "D365";
  region: string;
  entityCount: number;
  drift: boolean;
}

const SHORT: Record<ErpSystem, "SAP" | "ORA" | "D365"> = {
  "SAP S/4HANA": "SAP",
  "Oracle Fusion": "ORA",
  D365: "D365",
};

const REGION: Record<string, string> = {
  "S4P-EU1": "Europe",
  "S4P-EU2": "Europe",
  "S4P-ME1": "Middle East",
  "S4P-APAC1": "APAC",
  "S4P-APAC2": "APAC",
  "S4P-AMS1": "Americas",
  "S4P-AMS2": "Americas",
  "S4P-IN1": "India",
  "S4P-GBL": "Global",
  "ORA-FUS-01": "Americas",
  "ORA-FUS-02": "Europe",
  "D365-CCN": "Consumer",
};

// Instances flagged with drift (state color only here).
const DRIFT_INSTANCES = new Set(["S4P-EU2", "S4P-AMS1"]);

export const SOURCE_INSTANCES: SourceInstance[] = ERP_SYSTEMS.map((e) => ({
  id: e.instance,
  erp: e.erp,
  short: SHORT[e.erp],
  region: REGION[e.instance] ?? "Global",
  entityCount: ENTITIES.filter((en) => en.erpInstance === e.instance).length,
  drift: DRIFT_INSTANCES.has(e.instance),
}));

export const ERP_COUNTS = {
  sap: SOURCE_INSTANCES.filter((s) => s.short === "SAP").length, // 9
  oracle: SOURCE_INSTANCES.filter((s) => s.short === "ORA").length, // 2
  d365: SOURCE_INSTANCES.filter((s) => s.short === "D365").length, // 1
  total: SOURCE_INSTANCES.length, // 12
};

// ----------------------------------------------------------------------------
// Drift detection items
// ----------------------------------------------------------------------------
export interface DriftItem {
  id: string;
  kind: string; // "CoA mismatch" etc.
  field: string; // account / attribute affected
  detail: string;
  instances: [string, string];
  stewardId: string;
  severity: TaskSeverity;
  status: "open" | "in-review" | "resolved";
  ageDays: number;
  sourceRef: string;
}

export const DRIFT_ITEMS: DriftItem[] = [
  {
    id: "DRIFT-2841",
    kind: "CoA mismatch",
    field: "Account 210400",
    detail:
      "Account 210400 (Accrued Liabilities) classification differs across instances",
    instances: ["S4P-EU2", "S4P-AMS1"],
    stewardId: "P-013", // Olivia Chen
    severity: "high",
    status: "open",
    ageDays: 4,
    sourceRef: "MDG·COA·210400",
  },
  {
    id: "DRIFT-2838",
    kind: "Entity attribute drift",
    field: "Functional currency",
    detail: "Functional-currency attribute mismatch for 2 entities vs master",
    instances: ["ORA-FUS-01", "S4P-AMS2"],
    stewardId: "P-006", // Diego Marchetti
    severity: "medium",
    status: "in-review",
    ageDays: 2,
    sourceRef: "MDG·ENT·ATTR-1182",
  },
  {
    id: "DRIFT-2835",
    kind: "Cost-center hierarchy",
    field: "Node CC-EMEA-300",
    detail: "Cost-center parent node reassigned in source, not yet harmonized",
    instances: ["S4P-EU1", "S4P-EU2"],
    stewardId: "P-004", // Tobias Lindgren
    severity: "medium",
    status: "open",
    ageDays: 6,
    sourceRef: "MDG·HIER·CC-EMEA-300",
  },
  {
    id: "DRIFT-2829",
    kind: "Tax code mapping",
    field: "VAT code DE-19",
    detail: "Tax code DE-19 mapped to two different canonical codes",
    instances: ["S4P-EU2", "D365-CCN"],
    stewardId: "P-013",
    severity: "high",
    status: "open",
    ageDays: 3,
    sourceRef: "MDG·TAX·DE-19",
  },
  {
    id: "DRIFT-2821",
    kind: "UoM mismatch",
    field: "Unit MT vs TON",
    detail: "Unit of measure MT vs TON inconsistent for materials master",
    instances: ["S4P-IN1", "S4P-APAC1"],
    stewardId: "P-006",
    severity: "low",
    status: "in-review",
    ageDays: 1,
    sourceRef: "MDG·UOM·MAT-44",
  },
  {
    id: "DRIFT-2814",
    kind: "Profit-center drift",
    field: "PC-REN-021",
    detail: "Profit-center attribute changed in source ahead of governance cycle",
    instances: ["S4P-GBL", "S4P-AMS1"],
    stewardId: "P-004",
    severity: "medium",
    status: "open",
    ageDays: 5,
    sourceRef: "MDG·PC·PC-REN-021",
  },
  {
    id: "DRIFT-2807",
    kind: "Currency config",
    field: "Rate type M vs EOM",
    detail: "FX rate-type configuration differs between instances",
    instances: ["ORA-FUS-02", "S4P-EU1"],
    stewardId: "P-006",
    severity: "low",
    status: "open",
    ageDays: 2,
    sourceRef: "MDG·FX·RT-CONF",
  },
];

// ----------------------------------------------------------------------------
// Harmonization stats
// ----------------------------------------------------------------------------
const ACCOUNTS_MAPPED = 8742;
const CANONICAL_ACCOUNTS = 1184;

export const HARMONIZATION_STATS = {
  instancesUnified: ERP_COUNTS.total, // 12
  accountsMapped: ACCOUNTS_MAPPED,
  canonicalAccounts: CANONICAL_ACCOUNTS,
  entitiesModeled: ENTITIES.length, // 214
  harmonizedPct: 98.6,
  openDrift: DRIFT_ITEMS.filter((d) => d.status !== "resolved").length,
  // last full reconciliation of source -> canonical
  lastSync: "Today 6:02 AM",
  recordsHarmonizedToday: 1_284_902 + rng.int(0, 9999),
};
