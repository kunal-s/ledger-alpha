import type {
  LegalEntity,
  Segment,
  SegmentCode,
  CloseStatus,
} from "@/types";
import {
  COUNTRIES,
  ERP_SYSTEMS,
  SEGMENT_DEFS,
  type CountryDef,
} from "@/data/pools";
import { makeRng } from "@/data/rng";
import { PEOPLE } from "@/data/people";

const rng = makeRng(0xa1c2);

// Distribution of ~214 entities across the 6 segments.
const SEGMENT_ENTITY_COUNTS: Record<SegmentCode, number> = {
  CPL: 38,
  CEP: 44,
  CIN: 41,
  CMT: 33,
  CCN: 29,
  CRE: 29,
};

const CLOSE_STATUSES: CloseStatus[] = [
  "certified",
  "review",
  "in-progress",
  "in-progress",
  "blocked",
  "not-started",
];

// Recognizable descriptor words to build entity legal names.
const ENTITY_DESCRIPTORS: Record<SegmentCode, string[]> = {
  CPL: ["Terminals", "Logistics", "Port Services", "Freight", "Marine", "Container Lines"],
  CEP: ["Power", "Energy", "Generation", "Grid Services", "Utilities", "Gas & Power"],
  CIN: ["Infrastructure", "Construction", "Engineering", "Rail", "Highways", "Build"],
  CMT: ["Materials", "Cement", "Steel", "Chemicals", "Aggregates", "Minerals"],
  CCN: ["Consumer", "Retail", "Brands", "Foods", "Distribution", "Goods"],
  CRE: ["Renewables", "Solar", "Wind", "Clean Power", "Green Energy", "Hydro"],
};

const SUFFIXES: Record<string, string> = {
  AE: "LLC",
  SG: "Pte Ltd",
  IN: "Pvt Ltd",
  US: "Inc.",
  GB: "Ltd",
  DE: "GmbH",
  BR: "Ltda",
  NL: "B.V.",
  FR: "SAS",
  SA: "JSC",
};

function controllerFor(segment: SegmentCode): string {
  const inSeg = PEOPLE.filter(
    (p) => p.segment === segment && p.role === "GL Accountant"
  );
  if (inSeg.length) return rng.pick(inSeg).id;
  return rng.pick(PEOPLE.filter((p) => p.role === "GL Accountant")).id;
}

function buildEntities(): LegalEntity[] {
  const out: LegalEntity[] = [];
  let erpCursor = 0;

  for (const segDef of SEGMENT_DEFS) {
    const count = SEGMENT_ENTITY_COUNTS[segDef.code];
    const segCountries = COUNTRIES.filter((c) =>
      segDef.countries.includes(c.code)
    );
    const countryTally: Record<string, number> = {};

    for (let i = 0; i < count; i++) {
      const country: CountryDef = segCountries[i % segCountries.length];
      countryTally[country.code] = (countryTally[country.code] ?? 0) + 1;
      const seq = String(countryTally[country.code]).padStart(2, "0");
      const id = `CG-${segDef.code}-${country.code}-${seq}`;

      const descriptor = ENTITY_DESCRIPTORS[segDef.code][
        i % ENTITY_DESCRIPTORS[segDef.code].length
      ];
      const suffix = SUFFIXES[country.code] ?? "Ltd";
      const name = `Continental ${descriptor} ${country.name === "United Arab Emirates" ? "UAE" : country.name === "United Kingdom" ? "UK" : country.name === "United States" ? "USA" : country.name} ${suffix}`;

      // ERP assignment — most on SAP, a couple on Oracle/D365 (A2).
      const erp = ERP_SYSTEMS[erpCursor % ERP_SYSTEMS.length];
      erpCursor++;

      out.push({
        id,
        name,
        segment: segDef.code,
        country: country.name,
        countryCode: country.code,
        functionalCcy: country.ccy,
        erp: erp.erp,
        erpInstance: erp.instance,
        gaap: country.gaap,
        closeStatus: rng.pick(CLOSE_STATUSES),
        controller: controllerFor(segDef.code),
      });
    }
  }
  return out;
}

export const ENTITIES: LegalEntity[] = buildEntities();

export const entitiesById = Object.fromEntries(
  ENTITIES.map((e) => [e.id, e])
);

export function entityName(id: string): string {
  return entitiesById[id]?.name ?? id;
}

// ~30 "named" entities surfaced first in lists.
export const NAMED_ENTITIES = ENTITIES.slice(0, 30);

// Build segment roll-ups (A2) from the generated entities.
export const SEGMENTS: Segment[] = SEGMENT_DEFS.map((def) => {
  const segEntities = ENTITIES.filter((e) => e.segment === def.code);
  const certified = segEntities.filter(
    (e) => e.closeStatus === "certified"
  ).length;
  const blocked = segEntities.filter((e) => e.closeStatus === "blocked").length;
  const sr = makeRng(def.code.charCodeAt(0) * 131 + def.code.charCodeAt(1));
  return {
    code: def.code,
    name: def.name,
    entityCount: segEntities.length,
    closeProgress: Math.min(0.99, 0.42 + (certified / segEntities.length) * 0.7),
    daysToClose: Math.round(sr.range(4.1, 6.9) * 10) / 10,
    openExceptions: 3 + blocked * 2 + sr.int(0, 6),
  };
});

export const segmentByCode = Object.fromEntries(
  SEGMENTS.map((s) => [s.code, s])
);

export const TOTAL_ENTITIES = ENTITIES.length;
