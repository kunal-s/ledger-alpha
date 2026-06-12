import { cn } from "@/lib/utils";

type Tone = "ok" | "warn" | "danger" | "info" | "neutral";

// Central status -> {label, tone, dot} map across all entity statuses.
const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  // Close / task
  certified: { label: "Certified", tone: "ok" },
  review: { label: "In Review", tone: "warn" },
  "in-progress": { label: "In Progress", tone: "info" },
  blocked: { label: "Blocked", tone: "danger" },
  "not-started": { label: "Not Started", tone: "neutral" },
  // Recon
  "auto-certified": { label: "Auto-certified", tone: "ok" },
  "pending-review": { label: "Pending Review", tone: "warn" },
  exception: { label: "Exception", tone: "danger" },
  escalated: { label: "Escalated", tone: "danger" },
  // JE
  posted: { label: "Posted", tone: "ok" },
  pending: { label: "Pending", tone: "warn" },
  rejected: { label: "Rejected", tone: "danger" },
  draft: { label: "Draft", tone: "neutral" },
  // IC
  matched: { label: "Matched", tone: "ok" },
  mismatch: { label: "Mismatch", tone: "danger" },
  "in-transit": { label: "In Transit", tone: "info" },
  disputed: { label: "Disputed", tone: "danger" },
  // Disclosure
  approved: { label: "Approved", tone: "ok" },
  tagged: { label: "Tagged", tone: "info" },
  "in-review": { label: "In Review", tone: "warn" },
  drafted: { label: "Drafted", tone: "neutral" },
  // Agent action outcomes
  "auto-applied": { label: "Auto-applied", tone: "ok" },
  proposed: { label: "Proposed", tone: "info" },
  overridden: { label: "Overridden", tone: "warn" },
  // Agent / generic
  active: { label: "Active", tone: "ok" },
  idle: { label: "Idle", tone: "neutral" },
  paused: { label: "Paused", tone: "warn" },
  // Drift / governance
  open: { label: "Open", tone: "warn" },
  resolved: { label: "Resolved", tone: "ok" },
  // Consolidation / translation
  translated: { label: "Translated", tone: "ok" },
  translating: { label: "Translating", tone: "info" },
  // Filings
  filed: { label: "Filed", tone: "ok" },
  overdue: { label: "Overdue", tone: "danger" },
  // Audit / PBC
  requested: { label: "Requested", tone: "info" },
  provided: { label: "Provided", tone: "ok" },
  accepted: { label: "Accepted", tone: "ok" },
  // Access review
  current: { label: "Current", tone: "ok" },
  due: { label: "Due", tone: "warn" },
  // Integrations health
  healthy: { label: "Healthy", tone: "ok" },
  degraded: { label: "Degraded", tone: "warn" },
  down: { label: "Down", tone: "danger" },
  // Resolution cases
  "awaiting-vendor": { label: "Awaiting vendor", tone: "warn" },
  "awaiting-internal": { label: "Awaiting internal", tone: "info" },
};

const TONE_CLS: Record<Tone, { wrap: string; dot: string }> = {
  ok: { wrap: "bg-ok-subtle text-ok-foreground", dot: "bg-ok" },
  warn: { wrap: "bg-warn-subtle text-warn-foreground", dot: "bg-warn" },
  danger: { wrap: "bg-danger-subtle text-danger-foreground", dot: "bg-danger" },
  info: { wrap: "bg-info-subtle text-info-foreground", dot: "bg-info" },
  neutral: { wrap: "bg-secondary text-secondary-foreground", dot: "bg-muted-foreground" },
};

interface StatusChipProps {
  status: string;
  className?: string;
  dot?: boolean;
  /** override label */
  label?: string;
}

export function StatusChip({ status, className, dot = true, label }: StatusChipProps) {
  const def = STATUS_MAP[status] ?? { label: label ?? status, tone: "neutral" as Tone };
  const tc = TONE_CLS[def.tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-2xs font-medium",
        tc.wrap,
        className
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", tc.dot)} />}
      {label ?? def.label}
    </span>
  );
}
