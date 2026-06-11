// Master Data Governance — chart of accounts, cost centres and entity master,
// with drift flags across instances and pending harmonization requests.
import { GL_ACCOUNTS } from "@/data/pools";
import { ENTITIES } from "@/data/entities";
import { DRIFT_ITEMS, ERP_COUNTS } from "@/data/dataLayer";
import { makeRng } from "@/data/rng";

const rng = makeRng(0x8010);

const DRIFT_ACCOUNTS = new Set(["2110", "2210", "1250"]);

export interface CoaRow {
  code: string;
  name: string;
  type: string;
  canonical: string;
  instancesMapped: number;
  drift: boolean;
}

export const COA_MASTER: CoaRow[] = GL_ACCOUNTS.map((a) => {
  const drift = DRIFT_ACCOUNTS.has(a.code);
  return {
    code: a.code,
    name: a.name,
    type: a.type,
    canonical: `${a.code}00`,
    instancesMapped: drift ? ERP_COUNTS.total - rng.int(1, 2) : ERP_COUNTS.total,
    drift,
  };
});

export interface CostCentre {
  code: string;
  name: string;
  parent: string;
  ownerSegment: string;
  drift: boolean;
}

export const COST_CENTRES: CostCentre[] = [
  { code: "CC-GRP-000", name: "Group", parent: "—", ownerSegment: "Group", drift: false },
  { code: "CC-EMEA-300", name: "EMEA Shared Services", parent: "CC-GRP-000", ownerSegment: "CPL", drift: true },
  { code: "CC-APAC-400", name: "APAC Operations", parent: "CC-GRP-000", ownerSegment: "CPL", drift: false },
  { code: "CC-CEP-210", name: "Energy Generation", parent: "CC-GRP-000", ownerSegment: "CEP", drift: false },
  { code: "CC-CIN-520", name: "Infrastructure Projects", parent: "CC-GRP-000", ownerSegment: "CIN", drift: false },
  { code: "CC-CMT-610", name: "Materials Plants", parent: "CC-GRP-000", ownerSegment: "CMT", drift: false },
  { code: "CC-REN-021", name: "Renewables Assets", parent: "CC-GRP-000", ownerSegment: "CRE", drift: true },
  { code: "CC-CCN-710", name: "Consumer Brands", parent: "CC-GRP-000", ownerSegment: "CCN", drift: false },
];

export interface EntityMasterRow {
  id: string;
  name: string;
  segment: string;
  functionalCcy: string;
  gaap: string;
  erp: string;
  drift: boolean;
}

const DRIFT_ENTITIES = new Set(["CG-CMT-DE-02", "CG-CPL-AE-02"]);

export const ENTITY_MASTER: EntityMasterRow[] = ENTITIES.slice(0, 16).map((e) => ({
  id: e.id,
  name: e.name,
  segment: e.segment,
  functionalCcy: e.functionalCcy,
  gaap: e.gaap,
  erp: e.erpInstance,
  drift: DRIFT_ENTITIES.has(e.id),
}));

// Pending harmonization requests — reuse the drift items as steward requests.
export interface HarmonizationRequest {
  id: string;
  kind: string;
  field: string;
  stewardId: string;
  instances: [string, string];
  severity: string;
  status: string;
  ageDays: number;
  sourceRef: string;
}

export const HARMONIZATION_REQUESTS: HarmonizationRequest[] = DRIFT_ITEMS.map(
  (d) => ({
    id: d.id.replace("DRIFT", "MDG-REQ"),
    kind: d.kind,
    field: d.field,
    stewardId: d.stewardId,
    instances: d.instances,
    severity: d.severity,
    status: d.status,
    ageDays: d.ageDays,
    sourceRef: d.sourceRef,
  })
);

export const MDG_STATS = {
  accounts: COA_MASTER.length,
  coaDrift: COA_MASTER.filter((c) => c.drift).length,
  costCentres: COST_CENTRES.length,
  ccDrift: COST_CENTRES.filter((c) => c.drift).length,
  entities: ENTITIES.length,
  entityDrift: DRIFT_ENTITIES.size,
  pendingRequests: HARMONIZATION_REQUESTS.filter((r) => r.status !== "resolved")
    .length,
};
