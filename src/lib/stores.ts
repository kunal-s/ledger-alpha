import { create } from "zustand";
import type { AppRole, CurrencyCode } from "@/types";
import { FX_RATES } from "@/lib/fx";

// ----------------------------------------------------------------------------
// Currency store — group-presentation currency (USD/EUR/GBP)
// ----------------------------------------------------------------------------
interface CurrencyState {
  ccy: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  setCcy: (ccy: CurrencyCode) => void;
}

export const useCurrencyStore = create<CurrencyState>((set) => ({
  ccy: "USD",
  rates: FX_RATES,
  setCcy: (ccy) => set({ ccy }),
}));

// ----------------------------------------------------------------------------
// Role store — the active persona (drives role-aware surfaces)
// ----------------------------------------------------------------------------
interface RoleState {
  role: AppRole;
  setRole: (role: AppRole) => void;
}

export const useRoleStore = create<RoleState>((set) => ({
  role: "Financial Reporting Manager",
  setRole: (role) => set({ role }),
}));

// ----------------------------------------------------------------------------
// Period store — close period & workday
// ----------------------------------------------------------------------------
interface PeriodState {
  period: string; // "P06 FY26"
  wd: number; // working day
}

export const usePeriodStore = create<PeriodState>(() => ({
  period: "P06 FY26",
  wd: 3,
}));
