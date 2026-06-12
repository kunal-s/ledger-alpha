# CLAUDE.md — LedgerAlpha prototype

> This file is auto-loaded into every Claude Code session in this repo. It holds the **always-on rules**.
> The **full source of truth** is [`docs/build-spec.md`](docs/build-spec.md) — consult the relevant
> section before building each screen. Do not contradict it; if something here and the spec ever differ,
> the spec wins and you should flag the discrepancy.

## What we're building
**LedgerAlpha** — a demo-ready, autonomous ("cobotic") Record-to-Report platform that sits as a
governance-and-automation layer **on top of** mature ERPs (SAP S/4HANA, Oracle Fusion, D365), unifies
every posting into a single golden-source data layer, and runs a fleet of finance AI agents against the
close — every action logged, attributable, and reversible.

- **Customer (fictional):** Continental Group — global diversified conglomerate, FY25 revenue USD 38.6B,
  214 legal entities, 9 SAP S/4HANA + 2 Oracle Fusion + 1 D365, six segments (CPL, CEP, CIN, CMT, CCN, CRE).
- **Primary persona:** Helena Vance — Group Controller & Chief Accounting Officer (the logged-in user).
- **Thesis:** "LedgerAlpha is the one trusted layer above your ERPs where the whole close is unified,
  automated by agents, and provable to an auditor — line by line, back to source."

## Spec section map (read on demand from `docs/build-spec.md`)
- A2 — seeded world: entities, 15-person roster, 9-agent fleet.
- A4 — realism anchors: identifier formats, FX rates, number/timestamp style.
- A5 — information architecture: sidebar order, chrome, full route map.
- A6 — data model: typed entities + seed volumes (incl. ResolutionCase, CaseMessage, CopilotMessage).
- A7 — per-screen specifications (the detail for each route).
- A9 — demo walkthrough (the click path the build must support with no dead-ends).
- A10 — phasing (Phase 1 hero screens first, to high polish).
- Part B — the ordered build prompts (Prompt 0 → 15, incl. 4A Resolution Hub, 4B Ask LedgerAlpha).

## Standing rules (apply to EVERY change — non-negotiable)
1. **Stack:** React 18 + TypeScript + Vite + Tailwind + shadcn/ui + Recharts + React Router v6 + Zustand.
   No backend, no auth, no persistence — in-memory seeded data only (resets on reload). Responsive to 1024px.
2. **Reuse the foundation:** after Prompt 0, the `<AppShell>` (sidebar + top bar + context strip), design
   tokens, Zustand stores, seed data, and the component vocabulary (KpiTile, SeverityBadge, StatusChip,
   ActivityRow, PageHeader, ConfidenceChip, TraceToSource, plus copilot drawer + case-thread components)
   already exist. Import and reuse — never rebuild them.
3. **Aesthetic (A3):** Linear / Stripe Dashboard / Atlan — calm, premium, information-dense, light mode
   default. A tool, not a presentation. No gradient hero charts, no marketing styling.
4. **Realism (A4) — hard rules:** real identifier formats (`CG-CPL-AE-01`, `JE-2026-06-CEP-04417`,
   `REC-110200-CG-CPL-AE-01`, `IC-…↔…-0231`, `RUN-RX01-20260610-0884`, `CASE-2026-06-0231`); globally
   diverse names; ISO-code currency (`USD 8.7M`, `EUR 6.4M`); one-decimal percentages (`73.4%`); real
   timestamps (`9:47 AM`, `Wed 10 Jun 11:08 AM`). **No lorem ipsum, no round numbers, no empty states.**
   Every agent-touched figure carries a ConfidenceChip + TraceToSource link.
5. **Currency:** group-presentation figures derive from `useCurrencyStore` (USD/EUR/GBP via seed FX rates
   USD→EUR 0.9234, USD→GBP 0.7891); entity **functional-currency** figures stay fixed. Consolidation
   visibly recomputes IAS 21 translation + CTA on switch.
6. **Glass-box motif:** every agent action / case message / approval is logged with before→after state,
   actor (Human/Agent/Vendor), materiality, timestamp, and is reproducible "for an external auditor
   without model weights." The Control Plane is the centre of gravity.
7. **Demo build (A10):** modals/wizards resolve to toast confirmations; file pickers don't really upload;
   case channels (email/Teams/Slack/vendor portal) are mocked; "live" feeds use simple intervals for
   subtle motion only — no real network.
8. **Discipline:** end every section with a working `npm run dev`. Commit after each prompt with a message
   naming the section. Build Phase 1 hero screens to high polish before Phase 2.

## Stores (src/lib)
`useCurrencyStore` (ccy + rates) · `useRoleStore` (active persona) · `usePeriodStore` (P06 FY26, WD+3) ·
`useCopilotStore` (drawer open + transcript). All in-memory, seeded on load.

## Folder conventions
`src/pages/` (one component per route) · `src/components/` (shared; shadcn primitives in
`src/components/ui/`) · `src/data/` (seed) · `src/types/` (typed entities) · `src/lib/` (stores, fx,
formatters). A single `<AppShell>` wraps all routes.

## Build order
Run Part B prompts in order: **0** (scaffold/shell/seed) → **1** (Command Center) → **2** (Unified Data
Layer) → **3** (Agent Fleet) → **4** (Reconciliations) → **4A** (Resolution Hub) → **4B** (Ask LedgerAlpha)
→ **5** (Consolidation) → **6** (Control Plane) → **7** (Lineage) [Phase 1 complete — polish here] →
**8–13** (Phase 2 round-out) → **14–15** (Phase 3). See `docs/build-spec.md` Part B for each block.
