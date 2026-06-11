// Management Reporting — segment P&L vs budget/forecast, group flux analysis,
// and VR-02 Fluxion's auto-drafted narratives. USD base; present via fmtMoney.
import { getGroupConsolidation } from "@/data/consolidation";
import { makeRng } from "@/data/rng";

const g = getGroupConsolidation("USD");
const rng = makeRng(0x4f10);

export interface SegmentPL {
  code: string;
  name: string;
  actual: number;
  budget: number;
  forecast: number;
  prior: number;
  variancePct: number; // vs budget
}

export const SEGMENT_PL: SegmentPL[] = g.segments.map((s) => {
  const actual = s.revenue;
  const budget = actual / (1 + rng.range(-0.075, 0.085));
  const forecast = actual * (1 + rng.range(-0.03, 0.05));
  const prior = actual * (1 - rng.range(0.02, 0.12));
  return {
    code: s.code,
    name: s.name,
    actual,
    budget,
    forecast,
    prior,
    variancePct: ((actual - budget) / budget) * 100,
  };
});

export const GROUP_PL_TOTAL = {
  actual: SEGMENT_PL.reduce((s, x) => s + x.actual, 0),
  budget: SEGMENT_PL.reduce((s, x) => s + x.budget, 0),
  forecast: SEGMENT_PL.reduce((s, x) => s + x.forecast, 0),
  prior: SEGMENT_PL.reduce((s, x) => s + x.prior, 0),
  get variancePct() {
    return ((this.actual - this.budget) / this.budget) * 100;
  },
};

// ----------------------------------------------------------------------------
// Group flux (P&L line items, actual vs budget vs prior)
// ----------------------------------------------------------------------------
export interface FluxLine {
  key: string;
  label: string;
  actual: number;
  budget: number;
  prior: number;
  variancePct: number;
  material: boolean;
}

const rev = g.revenue;
function line(
  key: string,
  label: string,
  actual: number,
  driftB: number,
  driftP: number
): FluxLine {
  const budget = actual / (1 + driftB);
  const prior = actual * (1 - driftP);
  const variancePct = budget !== 0 ? ((actual - budget) / Math.abs(budget)) * 100 : 0;
  return {
    key,
    label,
    actual,
    budget,
    prior,
    variancePct,
    material: Math.abs(variancePct) >= 5,
  };
}

const cos = -rev * 0.616;
const gross = rev + cos;
const opex = -rev * 0.214;
const ebit = gross + opex;
const finance = -rev * 0.028;
const pbt = ebit + finance;
const ni = g.netIncome;
const tax = ni - pbt;

export const FLUX_LINES: FluxLine[] = [
  line("revenue", "Revenue", rev, 0.041, 0.066),
  line("cos", "Cost of sales", cos, -0.028, -0.04),
  line("gross", "Gross profit", gross, 0.072, 0.085),
  line("opex", "Operating expenses", opex, 0.118, 0.03),
  line("ebit", "EBIT", ebit, 0.046, 0.092),
  line("finance", "Net finance cost", finance, 0.151, 0.02),
  line("pbt", "Profit before tax", pbt, 0.038, 0.088),
  line("tax", "Income tax", tax, -0.064, -0.05),
  line("ni", "Net income", ni, 0.049, 0.101),
];

// ----------------------------------------------------------------------------
// VR-02 Fluxion auto-drafted narratives (per material variance)
// ----------------------------------------------------------------------------
export interface FluxNarrative {
  key: string;
  label: string;
  variancePct: number;
  varianceUSD: number;
  draft: string;
  confidence: number;
}

const NARRATIVE: Record<string, (v: number) => string> = {
  revenue: (v) =>
    `Revenue is ${v >= 0 ? "ahead of" : "behind"} budget by ${Math.abs(v).toFixed(1)}%, driven primarily by CPL Ports & Logistics throughput and higher CEP Energy & Power tariffs. Volume effect +3.1pp, price/mix ${v >= 0 ? "+" : "-"}1.0pp; FX translation contributed -0.4pp. No one-off items.`,
  opex: (v) =>
    `Operating expenses are ${v >= 0 ? "above" : "below"} budget by ${Math.abs(v).toFixed(1)}%, mainly CIN Infrastructure project mobilization costs and accrued professional fees. ~60% phasing (expected to normalize by WD+5); ~40% structural. Recommend reclass review of CG-CIN-IN project accruals.`,
  finance: (v) =>
    `Net finance cost is ${Math.abs(v).toFixed(1)}% ${v >= 0 ? "higher than" : "lower than"} budget on intercompany loan rate resets and a stronger USD on translation of foreign-currency debt. Underlying rate effect dominates; no covenant impact.`,
  gross: (v) =>
    `Gross profit variance of ${Math.abs(v).toFixed(1)}% reflects the revenue beat partially offset by input-cost inflation in CMT Materials. Margin ${v >= 0 ? "expanded" : "compressed"} ~0.6pp vs budget.`,
  ebit: (v) =>
    `EBIT is ${Math.abs(v).toFixed(1)}% ${v >= 0 ? "ahead of" : "behind"} budget, the net of the gross-margin beat and elevated operating expenses. Quality of earnings is high; phasing items are identified above.`,
  ni: (v) =>
    `Net income is ${Math.abs(v).toFixed(1)}% ${v >= 0 ? "above" : "below"} budget after a broadly in-line effective tax rate. Pillar Two top-up is immaterial this period.`,
  pbt: (v) =>
    `Profit before tax variance of ${Math.abs(v).toFixed(1)}% is consistent with the EBIT movement and finance-cost effects described above.`,
  tax: (v) =>
    `Income tax is ${Math.abs(v).toFixed(1)}% ${v >= 0 ? "above" : "below"} budget. The effective tax rate is broadly in line with plan; the variance reflects jurisdictional mix and a modest Pillar Two top-up in low-tax entities. No prior-year true-ups of note.`,
};

export const FLUX_NARRATIVES: FluxNarrative[] = FLUX_LINES.filter(
  (l) => l.material
).map((l) => ({
  key: l.key,
  label: l.label,
  variancePct: l.variancePct,
  varianceUSD: l.actual - l.budget,
  draft: (NARRATIVE[l.key] ?? ((v: number) => `${l.label} variance of ${Math.abs(v).toFixed(1)}% vs budget — driver analysis pending.`))(
    l.variancePct
  ),
  confidence: rng.range(0.84, 0.92),
}));

export const REPORTING_STATS = {
  segments: SEGMENT_PL.length,
  materialVariances: FLUX_LINES.filter((l) => l.material).length,
  narrativesDrafted: FLUX_NARRATIVES.length,
  groupVariancePct: GROUP_PL_TOTAL.variancePct,
};
