// Intercompany analysis — segment×segment balance matrix, mismatch queue and
// pair detail with IC-03 Matchbook's proposed resolution.
import type { IntercompanyPair, IcBreakReason, SegmentCode } from "@/types";
import { IC_PAIRS } from "@/data/intercompany";
import { entitiesById, SEGMENTS } from "@/data/entities";
import { compactNumber } from "@/lib/format";

export const pairById = Object.fromEntries(IC_PAIRS.map((p) => [p.id, p]));

// ----------------------------------------------------------------------------
// Segment-to-segment IC balance matrix (USD, from → to)
// ----------------------------------------------------------------------------
export interface MatrixCell {
  from: SegmentCode;
  to: SegmentCode;
  amountUSD: number;
  pairs: number;
  mismatches: number;
}

export const SEGMENT_CODES = SEGMENTS.map((s) => s.code);

export function buildMatrix(): MatrixCell[][] {
  const idx = Object.fromEntries(SEGMENT_CODES.map((c, i) => [c, i]));
  const grid: MatrixCell[][] = SEGMENT_CODES.map((from) =>
    SEGMENT_CODES.map((to) => ({ from, to, amountUSD: 0, pairs: 0, mismatches: 0 }))
  );
  for (const p of IC_PAIRS) {
    const fs = entitiesById[p.fromEntityId]?.segment;
    const ts = entitiesById[p.toEntityId]?.segment;
    if (fs == null || ts == null) continue;
    const cell = grid[idx[fs]][idx[ts]];
    cell.amountUSD += p.amountFromUSD;
    cell.pairs += 1;
    if (p.status === "mismatch" || p.status === "disputed") cell.mismatches += 1;
  }
  return grid;
}

export const IC_MATRIX = buildMatrix();
export const IC_MATRIX_MAX = Math.max(
  1,
  ...IC_MATRIX.flat().map((c) => c.amountUSD)
);

// ----------------------------------------------------------------------------
// Mismatch queue
// ----------------------------------------------------------------------------
export const MISMATCH_QUEUE: IntercompanyPair[] = IC_PAIRS.filter(
  (p) => p.status === "mismatch" || p.status === "disputed"
).sort((a, b) => Math.abs(b.differenceUSD) - Math.abs(a.differenceUSD));

export const IC_BREAKDOWN = {
  total: IC_PAIRS.length,
  matched: IC_PAIRS.filter((p) => p.status === "matched").length,
  inTransit: IC_PAIRS.filter((p) => p.status === "in-transit").length,
  mismatch: IC_PAIRS.filter((p) => p.status === "mismatch").length,
  disputed: IC_PAIRS.filter((p) => p.status === "disputed").length,
  get queued() {
    return this.mismatch + this.disputed;
  },
  byReason: (["Rate", "Date", "Account", "Missing entry"] as IcBreakReason[]).map(
    (r) => ({
      reason: r,
      count: MISMATCH_QUEUE.filter((p) => p.breakReason === r).length,
    })
  ),
};

export const DEMO_MISMATCH = MISMATCH_QUEUE[0];

// ----------------------------------------------------------------------------
// Pair detail
// ----------------------------------------------------------------------------
export interface IcResolution {
  title: string;
  body: string;
  action: string;
}

export interface IcDetail {
  pair: IntercompanyPair;
  fromName: string;
  toName: string;
  fromFunc: string;
  toFunc: string;
  variancePct: number;
  resolution: IcResolution;
  elimination: { label: string; tone: "ok" | "warn" | "danger" };
}

function resolutionFor(p: IntercompanyPair): IcResolution {
  const diff = `USD ${compactNumber(Math.abs(p.differenceUSD))}`;
  const fromId = p.fromEntityId;
  const toId = p.toEntityId;
  switch (p.breakReason) {
    case "Rate":
      return {
        title: "FX rate alignment",
        body: `Legs booked at different FX rates. Re-translate the counterparty leg at the P06 closing rate and post an FX adjustment of ${diff} to ${toId}.`,
        action: "Apply rate alignment",
      };
    case "Date":
      return {
        title: "Timing / cut-off",
        body: `Counterparty booked the transaction in the next period. Recognize an in-transit accrual of ${diff} at ${toId} to align cut-off.`,
        action: "Post cut-off accrual",
      };
    case "Account":
      return {
        title: "Account remap",
        body: `Legs posted to non-canonical IC accounts. Reclassify both to the canonical IC account — net P&L impact nil.`,
        action: "Reclassify accounts",
      };
    case "Missing entry":
      return {
        title: "Mirror entry",
        body: `${toId} has no matching entry. Propose a mirror posting of ${diff} at ${toId} to mirror ${fromId}.`,
        action: "Propose mirror entry",
      };
    default:
      return {
        title: "Confirmed match",
        body: "Both legs agree within tolerance — no action required.",
        action: "Confirm match",
      };
  }
}

export function getIcDetail(id: string): IcDetail | undefined {
  const pair = pairById[id];
  if (!pair) return undefined;
  const from = entitiesById[pair.fromEntityId];
  const to = entitiesById[pair.toEntityId];
  const variancePct =
    pair.amountFromUSD !== 0
      ? (pair.differenceUSD / pair.amountFromUSD) * 100
      : 0;

  const elimination: IcDetail["elimination"] =
    pair.status === "matched"
      ? { label: "Ready to eliminate", tone: "ok" }
      : pair.status === "in-transit"
      ? { label: "Pending — timing", tone: "warn" }
      : { label: "Blocked — resolve break", tone: "danger" };

  return {
    pair,
    fromName: from?.name ?? pair.fromEntityId,
    toName: to?.name ?? pair.toEntityId,
    fromFunc: from?.functionalCcy ?? "USD",
    toFunc: to?.functionalCcy ?? "USD",
    variancePct,
    resolution: resolutionFor(pair),
    elimination,
  };
}
