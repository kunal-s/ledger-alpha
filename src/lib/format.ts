import type { CurrencyCode, FunctionalCurrency } from "@/types";
import { convert } from "@/lib/fx";

/**
 * Format a group-presentation USD amount into the active currency,
 * compact ISO-code style: "USD 8.7M", "EUR 1.2B", "GBP 412.6K".
 */
export function fmtMoney(amountUSD: number, ccy: CurrencyCode): string {
  const v = convert(amountUSD, ccy);
  return `${ccy} ${compactNumber(v)}`;
}

/** Format an entity functional-currency figure (NOT converted). */
export function fmtFunctional(
  amount: number,
  ccy: FunctionalCurrency
): string {
  return `${ccy} ${compactNumber(amount)}`;
}

/** Compact a number to K/M/B with one decimal, non-round. */
export function compactNumber(v: number): string {
  const abs = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1)}K`;
  return `${sign}${abs.toFixed(0)}`;
}

/** Full grouped number with thousands separators. */
export function fmtFull(v: number, ccy?: string): string {
  const s = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(v));
  return ccy ? `${ccy} ${s}` : s;
}

/** One-decimal percent: 73.4% (input as fraction 0..1). */
export function fmtPct(fraction: number): string {
  return `${(fraction * 100).toFixed(1)}%`;
}

/** One-decimal percent from an already-scaled value (e.g. 73.4). */
export function fmtPctValue(value: number): string {
  return `${value.toFixed(1)}%`;
}

/** Confidence as a 0–1 score shown as percent. */
export function fmtConfidence(score: number): string {
  return `${(score * 100).toFixed(1)}%`;
}

export function fmtInt(v: number): string {
  return new Intl.NumberFormat("en-US").format(v);
}
