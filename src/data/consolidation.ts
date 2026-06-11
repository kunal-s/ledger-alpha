// Consolidation & IAS 21 translation. Functional-currency trial balances are
// FIXED; everything presented in the group currency derives from these via
// closing/average/opening rates, so the whole set re-presents on a currency
// switch and a genuine CTA falls out to OCI.
import type {
  CurrencyCode,
  FunctionalCurrency,
  SegmentCode,
} from "@/types";
import { ENTITIES, entitiesById, SEGMENTS } from "@/data/entities";
import { FUNCTIONAL_TO_USD, FX_RATES } from "@/lib/fx";
import { IC_PAIRS } from "@/data/intercompany";
import { makeRng } from "@/data/rng";

// Period rate drift vs the closing rate (functional → USD). >1 means the
// functional currency was stronger against USD earlier in the period.
const RATE_DRIFT: Record<
  FunctionalCurrency,
  { opening: number; average: number }
> = {
  USD: { opening: 1, average: 1 },
  EUR: { opening: 1.021, average: 1.01 },
  GBP: { opening: 1.028, average: 1.013 },
  AED: { opening: 1.001, average: 1.0 }, // effectively pegged
  SGD: { opening: 1.016, average: 1.008 },
  INR: { opening: 1.041, average: 1.022 },
  BRL: { opening: 1.073, average: 1.038 },
};

export interface FuncTrialBalance {
  entityId: string;
  func: FunctionalCurrency;
  assetsFunc: number;
  liabilitiesFunc: number;
  equityFunc: number;
  openingEquityFunc: number;
  revenueFunc: number;
  expensesFunc: number;
  netIncomeFunc: number;
}

function buildTB(entityId: string): FuncTrialBalance {
  const e = entitiesById[entityId];
  const rng = makeRng(
    0xb000 + entityId.split("").reduce((s, c) => s + c.charCodeAt(0), 0)
  );
  const fx = FUNCTIONAL_TO_USD[e.functionalCcy];

  // Size the entity in USD, then express functional figures (fixed) by /rate.
  const usdAssets = rng.amount(58_000_000, 6_400_000_000);
  const liabRatio = rng.range(0.34, 0.69);
  const usdLiab = usdAssets * liabRatio;
  const usdEquity = usdAssets - usdLiab;
  const usdRevenue = usdAssets * rng.range(0.42, 1.35);
  const margin = rng.range(0.04, 0.21);
  const usdNetIncome = usdRevenue * margin;
  const usdExpenses = usdRevenue - usdNetIncome;
  const usdOpeningEquity = usdEquity - usdNetIncome;

  return {
    entityId,
    func: e.functionalCcy,
    assetsFunc: usdAssets / fx,
    liabilitiesFunc: usdLiab / fx,
    equityFunc: usdEquity / fx,
    openingEquityFunc: usdOpeningEquity / fx,
    revenueFunc: usdRevenue / fx,
    expensesFunc: usdExpenses / fx,
    netIncomeFunc: usdNetIncome / fx,
  };
}

export const FUNC_TBS: Record<string, FuncTrialBalance> = Object.fromEntries(
  ENTITIES.map((e) => [e.id, buildTB(e.id)])
);

export interface IAS21Rates {
  closing: number; // functional → presentation
  average: number;
  opening: number;
}

export function getRates(
  func: FunctionalCurrency,
  pres: CurrencyCode
): IAS21Rates {
  const funcUsdClosing = FUNCTIONAL_TO_USD[func];
  const presFactor = FX_RATES[pres]; // USD → presentation
  const drift = RATE_DRIFT[func];
  return {
    closing: funcUsdClosing * presFactor,
    average: funcUsdClosing * drift.average * presFactor,
    opening: funcUsdClosing * drift.opening * presFactor,
  };
}

export interface Translation {
  entityId: string;
  func: FunctionalCurrency;
  pres: CurrencyCode;
  // Display rates functional → presentation (so functional × rate ties to the
  // fmtMoney-presented figure). Figures below are stored in USD and presented
  // via fmtMoney, so a currency switch re-presents everything live.
  rates: IAS21Rates;
  tb: FuncTrialBalance;
  // USD figures (present with fmtMoney(x, pres))
  assets: number;
  liabilities: number;
  netAssets: number;
  revenue: number;
  expenses: number;
  netIncome: number;
  openingEquityTranslated: number; // at opening rate
  netIncomeTranslated: number; // at average rate
  cta: number; // to OCI
  closingEquity: number; // opening + NI + CTA
}

// IAS 21 current-rate method. Figures are computed in USD using the
// functional→USD closing/average/opening rates (this is where CTA arises);
// `rates` is functional→presentation for on-screen display.
export function translateEntity(
  entityId: string,
  pres: CurrencyCode
): Translation {
  const tb = FUNC_TBS[entityId];
  const usd = getRates(tb.func, "USD"); // functional → USD (figures)
  const rates = getRates(tb.func, pres); // functional → presentation (display)

  const assets = tb.assetsFunc * usd.closing;
  const liabilities = tb.liabilitiesFunc * usd.closing;
  const netAssets = assets - liabilities; // = equityFunc * closing

  const revenue = tb.revenueFunc * usd.average;
  const expenses = tb.expensesFunc * usd.average;
  const netIncome = tb.netIncomeFunc * usd.average;

  const openingEquityTranslated = tb.openingEquityFunc * usd.opening;
  const netIncomeTranslated = netIncome; // at average rate
  // CTA is the balancing exchange difference taken to OCI.
  const cta = netAssets - (openingEquityTranslated + netIncomeTranslated);

  return {
    entityId,
    func: tb.func,
    pres,
    rates,
    tb,
    assets,
    liabilities,
    netAssets,
    revenue,
    expenses,
    netIncome,
    openingEquityTranslated,
    netIncomeTranslated,
    cta,
    closingEquity: openingEquityTranslated + netIncomeTranslated + cta,
  };
}

// ----------------------------------------------------------------------------
// Group rollup (USD base; present via the switcher)
// ----------------------------------------------------------------------------
export interface SegmentRollup {
  code: SegmentCode;
  name: string;
  entityCount: number;
  assets: number;
  revenue: number;
  netIncome: number;
  cta: number;
  closeProgress: number;
  translated: number; // entities translated
}

export interface GroupConsolidation {
  pres: CurrencyCode;
  assets: number;
  liabilities: number;
  revenue: number;
  netIncome: number;
  cta: number;
  equity: number;
  segments: SegmentRollup[];
  eliminations: {
    icRevenue: number;
    icBalances: number;
    investment: number;
    minorityInterest: number;
    pairs: number;
  };
}

function translationStatusValue(closeStatus: string): number {
  return closeStatus === "certified" || closeStatus === "review"
    ? 1
    : closeStatus === "in-progress"
    ? 0.5
    : 0;
}

export function getGroupConsolidation(pres: CurrencyCode): GroupConsolidation {
  const segments: SegmentRollup[] = SEGMENTS.map((seg) => {
    const segEntities = ENTITIES.filter((e) => e.segment === seg.code);
    let assets = 0,
      revenue = 0,
      netIncome = 0,
      cta = 0,
      translated = 0;
    for (const e of segEntities) {
      const t = translateEntity(e.id, pres);
      assets += t.assets;
      revenue += t.revenue;
      netIncome += t.netIncome;
      cta += t.cta;
      if (translationStatusValue(e.closeStatus) === 1) translated += 1;
    }
    return {
      code: seg.code,
      name: seg.name,
      entityCount: segEntities.length,
      assets,
      revenue,
      netIncome,
      cta,
      closeProgress: seg.closeProgress,
      translated,
    };
  });

  const assets = segments.reduce((s, x) => s + x.assets, 0);
  const revenue = segments.reduce((s, x) => s + x.revenue, 0);
  const netIncome = segments.reduce((s, x) => s + x.netIncome, 0);
  const cta = segments.reduce((s, x) => s + x.cta, 0);

  let liabilities = 0,
    equity = 0;
  for (const e of ENTITIES) {
    const t = translateEntity(e.id, pres);
    liabilities += t.liabilities;
    equity += t.netAssets;
  }

  // Eliminations — derived as consistent ratios of the consolidated totals,
  // tagged with the real IC pair population.
  const icRevenue = revenue * 0.094;
  const icBalances = assets * 0.038;
  const investment = equity * 0.214;
  const minorityInterest = equity * 0.063;

  return {
    pres,
    assets,
    liabilities,
    revenue,
    netIncome,
    cta,
    equity,
    segments,
    eliminations: {
      icRevenue,
      icBalances,
      investment,
      minorityInterest,
      pairs: IC_PAIRS.length,
    },
  };
}

export function translationStatus(
  closeStatus: string
): "translated" | "translating" | "pending" {
  const v = translationStatusValue(closeStatus);
  return v === 1 ? "translated" : v === 0.5 ? "translating" : "pending";
}

// ----------------------------------------------------------------------------
// Multi-GAAP bridge — re-present the same entity under IFRS / US GAAP / Local.
// ----------------------------------------------------------------------------
export type GaapBasis = "IFRS" | "US GAAP" | "Local";

export interface GaapAdjustment {
  label: string;
  standard: string;
  usGaapUSD: number; // delta to net income vs IFRS
  localUSD: number;
}

export interface GaapBridge {
  adjustments: GaapAdjustment[];
  netIncome: Record<GaapBasis, number>; // USD base
  equity: Record<GaapBasis, number>;
}

export function getGaapBridge(entityId: string): GaapBridge {
  const tb = FUNC_TBS[entityId];
  const fx = FUNCTIONAL_TO_USD[tb.func];
  const niUSD = tb.netIncomeFunc * fx;
  const eqUSD = tb.equityFunc * fx;
  const rng = makeRng(
    0xc000 + entityId.split("").reduce((s, c) => s + c.charCodeAt(0), 0)
  );

  const adjustments: GaapAdjustment[] = [
    {
      label: "Leases — operating vs finance",
      standard: "IFRS 16 / ASC 842",
      usGaapUSD: -niUSD * rng.range(0.01, 0.03),
      localUSD: -niUSD * rng.range(0.02, 0.05),
    },
    {
      label: "Revenue recognition timing",
      standard: "IFRS 15 / ASC 606",
      usGaapUSD: niUSD * rng.range(0.005, 0.02) * (rng.chance(0.5) ? 1 : -1),
      localUSD: niUSD * rng.range(0.01, 0.03) * (rng.chance(0.5) ? 1 : -1),
    },
    {
      label: "Development cost capitalization",
      standard: "IAS 38",
      usGaapUSD: -niUSD * rng.range(0.008, 0.022),
      localUSD: -niUSD * rng.range(0.0, 0.01),
    },
    {
      label: "Inventory — LIFO permitted (US)",
      standard: "IAS 2 / ASC 330",
      usGaapUSD: -niUSD * rng.range(0.0, 0.018),
      localUSD: 0,
    },
  ];

  const usGaapNI = niUSD + adjustments.reduce((s, a) => s + a.usGaapUSD, 0);
  const localNI = niUSD + adjustments.reduce((s, a) => s + a.localUSD, 0);

  return {
    adjustments,
    netIncome: { IFRS: niUSD, "US GAAP": usGaapNI, Local: localNI },
    equity: {
      IFRS: eqUSD,
      "US GAAP": eqUSD + (usGaapNI - niUSD),
      Local: eqUSD + (localNI - niUSD),
    },
  };
}

// CN-01 Keystone preparation snapshot.
export const KEYSTONE_PREP = {
  agentId: "CN-01",
  staged: 198,
  total: ENTITIES.length,
  eliminationsPosted: 1240,
  ctaComputed: true,
  confidence: 0.903,
  get progress() {
    return this.staged / this.total;
  },
};
