import type { CurrencyCode, FunctionalCurrency } from "@/types";

// Seed mid-rates (A1). USD is the base / group presentation default.
export const FX_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 0.9234, // USD -> EUR
  GBP: 0.7891, // USD -> GBP
};

// Broader table for entity functional-currency display contexts (A2).
// These are NOT used to convert group figures — entity functional figures
// stay fixed. Provided for realistic functional-currency labels.
export const FUNCTIONAL_TO_USD: Record<FunctionalCurrency, number> = {
  USD: 1,
  EUR: 1 / 0.9234,
  GBP: 1 / 0.7891,
  AED: 0.2723,
  SGD: 0.7421,
  INR: 0.012,
  BRL: 0.1814,
};

export const CCY_SYMBOL: Record<CurrencyCode, string> = {
  USD: "USD",
  EUR: "EUR",
  GBP: "GBP",
};

/**
 * Convert a USD group-presentation amount into the chosen presentation ccy.
 * Entity functional figures are NOT passed through here.
 */
export function convert(amountUSD: number, ccy: CurrencyCode): number {
  return amountUSD * FX_RATES[ccy];
}
