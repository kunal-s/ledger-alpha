import type { Person } from "@/types";

// 15 named people (A2). Helena Vance is the primary persona.
export const PEOPLE: Person[] = [
  {
    id: "P-001",
    name: "Helena Vance",
    title: "Group Controller & Chief Accounting Officer",
    role: "Financial Reporting Manager",
  },
  {
    id: "P-002",
    name: "Marcus Reyes",
    title: "Director, Consolidation",
    role: "Consolidation",
  },
  {
    id: "P-003",
    name: "Aisha Okonkwo",
    title: "Head of Intercompany",
    role: "Intercompany",
  },
  {
    id: "P-004",
    name: "Tobias Lindgren",
    title: "Senior GL Accountant",
    segment: "CRE",
    role: "GL Accountant",
  },
  {
    id: "P-005",
    name: "Priya Nair",
    title: "Financial Reporting Manager, APAC",
    segment: "CPL",
    role: "Financial Reporting Manager",
  },
  {
    id: "P-006",
    name: "Diego Marchetti",
    title: "GL Accountant",
    segment: "CMT",
    role: "GL Accountant",
  },
  {
    id: "P-007",
    name: "Sofia Almeida",
    title: "Intercompany Analyst",
    segment: "CIN",
    role: "Intercompany",
  },
  {
    id: "P-008",
    name: "Rahul Mehta",
    title: "Consolidation Accountant",
    role: "Consolidation",
  },
  {
    id: "P-009",
    name: "Grace Tan",
    title: "Financial Reporting Manager, Consumer",
    segment: "CCN",
    role: "Financial Reporting Manager",
  },
  {
    id: "P-010",
    name: "Jonas Werner",
    title: "GL Accountant",
    segment: "CEP",
    role: "GL Accountant",
  },
  {
    id: "P-011",
    name: "Fatima Al-Rashid",
    title: "Tax Director",
    role: "Tax Director",
  },
  {
    id: "P-012",
    name: "Kenji Watanabe",
    title: "Internal Audit Lead",
    role: "Internal Audit",
  },
  {
    id: "P-013",
    name: "Olivia Chen",
    title: "Senior Internal Auditor",
    role: "Internal Audit",
  },
  {
    id: "P-014",
    name: "Lena Fischer",
    title: "Disclosure & Reporting Specialist",
    role: "Financial Reporting Manager",
  },
  {
    id: "P-015",
    name: "David Brooks",
    title: "Engagement Partner",
    role: "External Auditor",
    external: true,
    org: "Hartwell & Brent",
  },
];

export const PRIMARY_PERSON = PEOPLE[0];

export const peopleById = Object.fromEntries(PEOPLE.map((p) => [p.id, p]));

export function personName(id: string): string {
  return peopleById[id]?.name ?? id;
}
