// 30-day trend series for the Command Center (deterministic, anchored to the
// current vital-sign values so the dashboard reconciles with the strip).
import { makeRng } from "@/data/rng";
import { VITAL_SIGNS } from "@/data/index";
import { format, subDays } from "date-fns";

const TODAY = new Date("2026-06-11T00:00:00");
const DAYS = 30;

export interface TrendPoint {
  day: string; // "Jun 11"
  iso: string;
  value: number;
}

export interface TrendSeries {
  key: string;
  points: TrendPoint[];
  current: number;
  prior: number; // value ~1 period (30d) ago
  deltaLabel: string;
  trend: "up" | "down" | "flat";
  goodWhen: "up" | "down";
}

function buildSeries(
  key: string,
  start: number,
  end: number,
  goodWhen: "up" | "down",
  seed: number,
  noise: number,
  decimals: number,
  deltaSuffix: string
): TrendSeries {
  const rng = makeRng(seed);
  const points: TrendPoint[] = [];
  for (let i = 0; i < DAYS; i++) {
    const t = i / (DAYS - 1);
    // ease-in-out interpolation start->end with bounded noise
    const eased = t * t * (3 - 2 * t);
    const base = start + (end - start) * eased;
    const jitter = (rng.next() - 0.5) * noise * (1 - t * 0.4);
    const d = subDays(TODAY, DAYS - 1 - i);
    const raw = i === DAYS - 1 ? end : base + jitter;
    points.push({
      day: format(d, "MMM d"),
      iso: format(d, "yyyy-MM-dd"),
      value: Number(raw.toFixed(decimals)),
    });
  }
  const current = points[points.length - 1].value;
  const prior = points[0].value;
  const diff = current - prior;
  const sign = diff > 0 ? "+" : "";
  const deltaLabel = `${sign}${diff.toFixed(decimals)}${deltaSuffix} vs P05`;
  const trend: "up" | "down" | "flat" =
    Math.abs(diff) < Math.pow(10, -decimals) ? "flat" : diff > 0 ? "up" : "down";
  return { key, points, current, prior, deltaLabel, trend, goodWhen };
}

const v = VITAL_SIGNS;

export const TRENDS: Record<string, TrendSeries> = {
  daysToClose: buildSeries(
    "daysToClose",
    7.2,
    v.daysToClose,
    "down",
    101,
    0.28,
    1,
    "d"
  ),
  autoCertified: buildSeries(
    "autoCertified",
    63.8,
    v.autoCertifiedPct,
    "up",
    102,
    1.6,
    1,
    "pp"
  ),
  jesAutomated: buildSeries(
    "jesAutomated",
    85.9,
    v.jesAutomatedPct,
    "up",
    103,
    1.1,
    1,
    "pp"
  ),
  openExceptions: buildSeries(
    "openExceptions",
    91,
    v.openExceptions,
    "down",
    104,
    6,
    0,
    ""
  ),
  agentActions: buildSeries(
    "agentActions",
    2410,
    v.agentActionsToday,
    "up",
    105,
    140,
    0,
    ""
  ),
  icMismatch: buildSeries(
    "icMismatch",
    16.4,
    v.icMismatchPct,
    "down",
    106,
    0.9,
    1,
    "pp"
  ),
};

// The three hero trend charts (reuse the same series).
export const HERO_TRENDS = {
  daysToClose: TRENDS.daysToClose,
  autoCertified: TRENDS.autoCertified,
  exceptionsBurndown: TRENDS.openExceptions,
};
