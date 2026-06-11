import { useState } from "react";
import { PageHeader, KpiTile } from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  COLLECTIONS,
  AGENT_GROUNDING_LIST,
  agentsGroundedBy,
  KNOWLEDGE_STATS,
  type Classification,
} from "@/data/knowledge";
import { fmtInt, fmtPct } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  BookMarked,
  Bot,
  Lock,
  ShieldCheck,
  Database,
  Clock,
  Users,
} from "lucide-react";

const CLS: Record<Classification, { variant: "default" | "warn" | "danger"; icon: typeof Lock }> = {
  Internal: { variant: "default", icon: ShieldCheck },
  Confidential: { variant: "warn", icon: Lock },
  Restricted: { variant: "danger", icon: Lock },
};

export function Knowledge() {
  const [agentId, setAgentId] = useState(AGENT_GROUNDING_LIST[0].id);
  const grounding = AGENT_GROUNDING_LIST.find((a) => a.id === agentId)!;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Knowledge Layer"
        description="The governed RAG store the agents reason over — the accounting manual, prior filings, audit memos, materiality matrices and authority schedules — with an access and governance overlay on every collection."
        icon={<BookMarked className="h-5 w-5" />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Collections"
          value={`${KNOWLEDGE_STATS.collections}`}
          accent="info"
          icon={<Database className="h-4 w-4" />}
        />
        <KpiTile
          label="Documents"
          value={fmtInt(KNOWLEDGE_STATS.docs)}
          accent="info"
        />
        <KpiTile
          label="Indexed Chunks"
          value={fmtInt(KNOWLEDGE_STATS.chunks)}
          sublabel={`${fmtPct(KNOWLEDGE_STATS.freshness)} fresh`}
          accent="ok"
        />
        <KpiTile
          label="Restricted"
          value={`${KNOWLEDGE_STATS.restricted}`}
          sublabel="access-controlled"
          accent="warn"
          icon={<Lock className="h-4 w-4" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Collections with governance overlay */}
        <div className="space-y-3 lg:col-span-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Database className="h-4 w-4" />
            RAG Collections · access & governance
          </div>
          {COLLECTIONS.map((c) => {
            const cls = CLS[c.classification];
            const ClsIcon = cls.icon;
            const grounds = agentsGroundedBy(c.id);
            return (
              <Card key={c.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{c.name}</span>
                      <Badge variant={cls.variant} className="gap-1">
                        <ClsIcon className="h-3 w-3" />
                        {c.classification}
                      </Badge>
                    </div>
                    <div className="mt-0.5 text-2xs text-muted-foreground">
                      {c.type}
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-2xs text-muted-foreground">
                    <div className="tnum">
                      {fmtInt(c.docs)} docs · {fmtInt(c.chunks)} chunks
                    </div>
                    <div className="mt-0.5 inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {c.lastIndexed}
                    </div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border/60 pt-3 sm:grid-cols-4">
                  <div>
                    <div className="text-2xs uppercase tracking-wide text-muted-foreground">
                      Owner
                    </div>
                    <div className="text-xs font-medium">{c.ownerRole}</div>
                  </div>
                  <div>
                    <div className="text-2xs uppercase tracking-wide text-muted-foreground">
                      Review
                    </div>
                    <div className="text-xs font-medium">{c.reviewCadence}</div>
                  </div>
                  <div>
                    <div className="text-2xs uppercase tracking-wide text-muted-foreground">
                      Access
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs font-medium">
                      <Users className="h-3 w-3 text-muted-foreground" />
                      {c.accessRoles.length} roles
                    </div>
                  </div>
                  <div>
                    <div className="text-2xs uppercase tracking-wide text-muted-foreground">
                      Grounds
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs font-medium">
                      <Bot className="h-3 w-3 text-info" />
                      {grounds.length} agents
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* What grounds this agent */}
        <div className="space-y-3">
          <Card>
            <CardHeader className="border-b border-border/70 py-2.5">
              <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Bot className="h-4 w-4 text-info" />
                What Grounds This Agent
              </CardTitle>
            </CardHeader>
            <div className="p-3">
              {/* Agent selector */}
              <div className="flex flex-wrap gap-1">
                {AGENT_GROUNDING_LIST.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => setAgentId(a.id)}
                    className={cn(
                      "rounded-md border px-1.5 py-1 font-mono text-2xs font-medium transition-colors",
                      agentId === a.id
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {a.id}
                  </button>
                ))}
              </div>

              <div className="mt-3 rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-info-subtle text-info-foreground">
                    <Bot className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-sm font-semibold">{grounding.name}</span>
                </div>
                <div className="mt-2.5 text-2xs uppercase tracking-wide text-muted-foreground">
                  Grounded in {grounding.collections.length} collections
                </div>
                <div className="mt-1.5 space-y-1.5">
                  {grounding.collections.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5"
                    >
                      <BookMarked className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="flex-1 truncate text-xs font-medium">
                        {c.name}
                      </span>
                      <Badge variant={CLS[c.classification].variant}>
                        {c.classification}
                      </Badge>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-2xs text-muted-foreground">
                  Every answer this agent produces is retrieved from and cited
                  against these governed sources — never ungrounded.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
