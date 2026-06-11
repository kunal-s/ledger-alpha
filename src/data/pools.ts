// Globally diverse pools for realistic generated data (A4 realism anchors).
import type { SegmentCode, FunctionalCurrency, ErpSystem, GaapLayer } from "@/types";

export interface CountryDef {
  code: string;
  name: string;
  ccy: FunctionalCurrency;
  gaap: GaapLayer;
}

// Countries grouped roughly by where each segment operates.
export const COUNTRIES: CountryDef[] = [
  { code: "AE", name: "United Arab Emirates", ccy: "AED", gaap: "IFRS" },
  { code: "SG", name: "Singapore", ccy: "SGD", gaap: "IFRS" },
  { code: "IN", name: "India", ccy: "INR", gaap: "Local GAAP" },
  { code: "US", name: "United States", ccy: "USD", gaap: "US GAAP" },
  { code: "GB", name: "United Kingdom", ccy: "GBP", gaap: "IFRS" },
  { code: "DE", name: "Germany", ccy: "EUR", gaap: "IFRS" },
  { code: "BR", name: "Brazil", ccy: "BRL", gaap: "Local GAAP" },
  { code: "NL", name: "Netherlands", ccy: "EUR", gaap: "IFRS" },
  { code: "FR", name: "France", ccy: "EUR", gaap: "IFRS" },
  { code: "SA", name: "Saudi Arabia", ccy: "AED", gaap: "IFRS" },
];

export const ERP_SYSTEMS: { erp: ErpSystem; instance: string }[] = [
  { erp: "SAP S/4HANA", instance: "S4P-EU1" },
  { erp: "SAP S/4HANA", instance: "S4P-EU2" },
  { erp: "SAP S/4HANA", instance: "S4P-ME1" },
  { erp: "SAP S/4HANA", instance: "S4P-APAC1" },
  { erp: "SAP S/4HANA", instance: "S4P-APAC2" },
  { erp: "SAP S/4HANA", instance: "S4P-AMS1" },
  { erp: "SAP S/4HANA", instance: "S4P-AMS2" },
  { erp: "SAP S/4HANA", instance: "S4P-IN1" },
  { erp: "SAP S/4HANA", instance: "S4P-GBL" },
  { erp: "Oracle Fusion", instance: "ORA-FUS-01" },
  { erp: "Oracle Fusion", instance: "ORA-FUS-02" },
  { erp: "D365", instance: "D365-CCN" },
];

// First/last name pools — deliberately diverse across regions.
export const FIRST_NAMES = [
  "Aarav", "Mei", "Liang", "Fatima", "Omar", "Sofia", "Lucas", "Yuki",
  "Ananya", "Kwame", "Ingrid", "Mateo", "Noor", "Hiroshi", "Zara", "Diego",
  "Elena", "Tariq", "Chloe", "Sven", "Amara", "Rohan", "Camila", "Wei",
  "Leila", "Marcus", "Priya", "Tobias", "Aisha", "Jonas", "Grace", "Kenji",
  "Olivia", "Lena", "David", "Rahul", "Sofia", "Nadia", "Samuel", "Ji-woo",
  "Bilal", "Freya", "Carlos", "Anika", "Theo", "Yara", "Henrik", "Mariam",
];

export const LAST_NAMES = [
  "Okonkwo", "Nakamura", "Silva", "Al-Rashid", "Kowalski", "Mwangi", "Petrov",
  "Reyes", "Lindgren", "Nair", "Marchetti", "Almeida", "Mehta", "Tan", "Werner",
  "Chen", "Fischer", "Brooks", "Haddad", "Schmidt", "Rossi", "Dubois", "Ferreira",
  "Kim", "Andersson", "Volkov", "Bauer", "Costa", "Yamamoto", "Bakshi", "Vance",
  "Olsson", "Navarro", "Ibrahim", "Larsson", "Mori", "Dasgupta", "Keller",
];

// Account names for recons / journals.
export const GL_ACCOUNTS = [
  { code: "1010", name: "Cash & Cash Equivalents", type: "Bank" },
  { code: "1020", name: "Short-term Investments", type: "Bank" },
  { code: "1210", name: "Trade Receivables", type: "GL" },
  { code: "1250", name: "Intercompany Receivables", type: "Intercompany" },
  { code: "1310", name: "Inventory — Raw Materials", type: "GL" },
  { code: "1320", name: "Inventory — Finished Goods", type: "GL" },
  { code: "1410", name: "Prepaid Expenses", type: "GL" },
  { code: "1510", name: "Property, Plant & Equipment", type: "GL" },
  { code: "1610", name: "Right-of-Use Assets", type: "GL" },
  { code: "1910", name: "Suspense — Clearing", type: "Suspense" },
  { code: "1920", name: "GR/IR Clearing", type: "Suspense" },
  { code: "2010", name: "Trade Payables", type: "GL" },
  { code: "2050", name: "Intercompany Payables", type: "Intercompany" },
  { code: "2110", name: "Accrued Liabilities", type: "GL" },
  { code: "2120", name: "Payroll Accruals", type: "GL" },
  { code: "2210", name: "VAT / GST Payable", type: "GL" },
  { code: "2310", name: "Lease Liabilities", type: "GL" },
  { code: "2410", name: "Deferred Tax Liability", type: "GL" },
  { code: "2510", name: "Provisions — Restructuring", type: "GL" },
  { code: "3010", name: "FX Translation Reserve", type: "GL" },
];

export const JE_DESCRIPTIONS = [
  "Monthly depreciation — PP&E run",
  "Payroll accrual reversal",
  "Prepaid insurance amortization",
  "Lease interest accretion (IFRS 16)",
  "Revenue cut-off adjustment",
  "Bank fee reclass",
  "Utilities accrual",
  "Intercompany interest accrual",
  "FX revaluation — monetary items",
  "Bonus provision true-up",
  "Inventory NRV write-down",
  "Deferred revenue release",
  "GR/IR clearing reclass",
  "Withholding tax accrual",
  "Freight accrual estimate",
  "Royalty accrual — licensing",
  "Cost-center reallocation",
  "Audit fee accrual",
  "Warranty provision update",
  "Capitalized interest entry",
];

export const IC_CATEGORIES = [
  "Intercompany Loan",
  "Management Services",
  "Goods — Transfer Pricing",
  "Royalty / Licensing",
  "Dividend Distribution",
  "Cost Recharge",
  "Treasury Pooling",
];

export const SEGMENT_DEFS: {
  code: SegmentCode;
  name: string;
  countries: string[];
}[] = [
  { code: "CPL", name: "CPL Ports & Logistics", countries: ["AE", "SG", "NL", "GB"] },
  { code: "CEP", name: "CEP Energy & Power", countries: ["SA", "AE", "US", "IN"] },
  { code: "CIN", name: "CIN Infrastructure", countries: ["IN", "AE", "BR", "GB"] },
  { code: "CMT", name: "CMT Materials", countries: ["DE", "BR", "US", "IN"] },
  { code: "CCN", name: "CCN Consumer", countries: ["GB", "FR", "DE", "SG"] },
  { code: "CRE", name: "CRE Renewables", countries: ["DE", "NL", "US", "GB"] },
];

export const DISCLOSURE_TITLES = [
  { title: "Revenue from Contracts with Customers", std: "IFRS 15", fw: "IFRS" },
  { title: "Leases", std: "IFRS 16", fw: "IFRS" },
  { title: "Financial Instruments — Risk", std: "IFRS 7", fw: "IFRS" },
  { title: "Income Taxes", std: "IAS 12", fw: "IFRS" },
  { title: "Pillar Two — Global Minimum Tax", std: "IAS 12 (Amd)", fw: "IFRS" },
  { title: "Impairment of Non-financial Assets", std: "IAS 36", fw: "IFRS" },
  { title: "Provisions & Contingent Liabilities", std: "IAS 37", fw: "IFRS" },
  { title: "Employee Benefits", std: "IAS 19", fw: "IFRS" },
  { title: "Segment Reporting", std: "IFRS 8", fw: "IFRS" },
  { title: "Climate-related Disclosures", std: "ESRS E1", fw: "ESRS" },
  { title: "Own Workforce", std: "ESRS S1", fw: "ESRS" },
  { title: "Business Combinations", std: "IFRS 3", fw: "IFRS" },
  { title: "Related Party Transactions", std: "IAS 24", fw: "IFRS" },
  { title: "Foreign Currency Translation", std: "IAS 21", fw: "IFRS" },
];

// Realistic time labels for "today" activity (A4).
export const TIME_LABELS = [
  "6:12 AM", "6:48 AM", "7:03 AM", "7:29 AM", "7:54 AM", "8:11 AM",
  "8:37 AM", "8:52 AM", "9:08 AM", "9:21 AM", "9:33 AM", "9:47 AM",
  "10:02 AM", "10:19 AM", "10:34 AM", "10:51 AM", "11:06 AM", "11:18 AM",
  "11:33 AM", "11:47 AM", "12:04 PM", "12:22 PM", "12:41 PM", "1:09 PM",
  "1:27 PM", "1:48 PM", "2:03 PM", "2:19 PM", "2:36 PM", "2:58 PM",
];

export const DAY_LABELS = [
  "Mon 8 Jun", "Tue 9 Jun", "Wed 10 Jun", "Thu 11 Jun",
];
