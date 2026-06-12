import { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { format } from "date-fns";
import {
  StatusChip,
  ConfidenceChip,
  TraceToSource,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChannelChip } from "@/components/resolution/ChannelChip";
import {
  caseById,
  APPROVAL_THRESHOLD,
  type Channel,
  type CaseMessage,
  type DecisionEntry,
  type AuthorType,
} from "@/data/resolution";
import { PRIMARY_PERSON } from "@/data/people";
import { agentName } from "@/data/agents";
import { fmtMoney } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  MessagesSquare,
  ArrowLeft,
  Bot,
  User,
  Building2,
  Sparkles,
  Send,
  Wand2,
  ShieldAlert,
  GitBranch,
  ExternalLink,
} from "lucide-react";
import type { ReactNode } from "react";

const CHANNELS: Channel[] = ["Email", "Teams", "Slack", "Vendor portal", "Internal note"];

const AUTHOR_META: Record<
  AuthorType,
  { icon: typeof Bot; cls: string; badge: "info" | "default" | "warn" }
> = {
  Agent: { icon: Bot, cls: "bg-info-subtle text-info-foreground", badge: "info" },
  Human: { icon: User, cls: "bg-secondary text-foreground", badge: "default" },
  Vendor: { icon: Building2, cls: "bg-warn-subtle text-warn-foreground", badge: "warn" },
};

function HeaderStat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-2xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}

export function ResolutionDetail() {
  const { caseId } = useParams<{ caseId: string }>();
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const c = caseId ? caseById[caseId] : undefined;

  const [messages, setMessages] = useState<CaseMessage[]>(() => c?.thread ?? []);
  const [log, setLog] = useState<DecisionEntry[]>(() => c?.decisionLog ?? []);
  const [channel, setChannel] = useState<Channel>(
    () => c?.agentDraft?.channel ?? "Email"
  );
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const aboveMateriality = useMemo(
    () => (c ? c.amountUSD >= APPROVAL_THRESHOLD : false),
    [c]
  );

  if (!c) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/resolution")}>
          <ArrowLeft className="h-4 w-4" />
          Resolution Hub
        </Button>
        <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <MessagesSquare className="h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-medium">Case not found</div>
        </Card>
      </div>
    );
  }

  const exceptionRoute =
    c.type === "IC mismatch"
      ? `/intercompany/${c.linkedExceptionId}`
      : c.type === "JE query"
      ? "/journals"
      : "/reconciliations";

  const stamp = () => format(new Date(), "h:mm a");

  const useAgentDraft = () => {
    if (!c.agentDraft) return;
    setChannel(c.agentDraft.channel);
    setDraft(c.agentDraft.body);
    toast("Agent draft loaded", {
      description: `${agentName(c.agentId)} draft inserted — review before sending.`,
      tone: "info",
    });
  };

  const send = () => {
    if (!draft.trim() || sending) return;
    setSending(true);
    const now = stamp();
    const outbound: CaseMessage = {
      id: `out-${now}-${messages.length}`,
      author: PRIMARY_PERSON.name,
      authorType: "Human",
      channel,
      timeLabel: `Today ${now}`,
      direction: "outbound",
      body: draft.trim(),
    };
    setMessages((m) => [...m, outbound]);
    setLog((l) => [
      ...l,
      {
        timeLabel: `Today ${now}`,
        actor: PRIMARY_PERSON.name,
        action: "Message sent",
        detail: `${channel} to ${c.counterparty}${aboveMateriality ? " (four-eyes approved · above materiality)" : ""}`,
      },
    ]);
    toast(aboveMateriality ? "Approved & sent (four-eyes)" : "Message sent", {
      description: `${channel} sent to ${c.counterparty}. Logged to the Control Plane as an audit record.`,
      tone: "ok",
    });
    setDraft("");

    // Mocked reply threads back (integration layer — no real send).
    window.setTimeout(() => {
      const rt = stamp();
      const reply: CaseMessage = {
        id: `in-${rt}`,
        author: c.counterparty.split(" — ")[0],
        authorType: c.type === "IC mismatch" ? "Human" : "Vendor",
        channel,
        timeLabel: `Today ${rt}`,
        direction: "inbound",
        body:
          c.type === "GR/IR"
            ? "Thanks — checking our remittance records. We applied 84.10 INR/USD per the agreed contract rate; sending the supporting breakdown so you can post the adjustment."
            : "Received — reviewing on our side and will confirm the figure shortly so you can clear the break.",
      };
      setMessages((m) => [...m, reply]);
      setLog((l) => [
        ...l,
        {
          timeLabel: `Today ${rt}`,
          actor: reply.author,
          action: "Reply received",
          detail: `${channel} · ${c.counterparty}`,
        },
      ]);
      setSending(false);
    }, 1600);
  };

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate("/resolution")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Resolution Hub
      </button>

      {/* Header */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-foreground">
              <MessagesSquare className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-base font-semibold tracking-tight">
                  {c.id}
                </h1>
                <StatusChip status={c.status} />
                <Badge variant="outline">{c.type}</Badge>
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                {c.entityId} · counterparty{" "}
                <span className="font-medium text-foreground">{c.counterparty}</span>{" "}
                · aged {c.ageDays}d
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                {c.channels.map((ch) => (
                  <ChannelChip key={ch} channel={ch} />
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-5">
            <HeaderStat label={`Amount (${ccy})`}>
              <span className="text-lg font-semibold tnum">
                {fmtMoney(c.amountUSD, ccy)}
              </span>
            </HeaderStat>
            <HeaderStat label="Owner">
              <span className="text-sm font-medium">{PRIMARY_PERSON.name}</span>
            </HeaderStat>
          </div>
        </div>
      </Card>

      {/* Two-pane: context + thread */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* LEFT — context */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Linked Exception
              </CardTitle>
              <button
                onClick={() => navigate(exceptionRoute)}
                className="flex items-center gap-1 text-2xs font-medium text-primary hover:underline"
              >
                {c.linkedExceptionId}
                <ExternalLink className="h-3 w-3" />
              </button>
            </CardHeader>
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold tnum">
                  {fmtMoney(c.amountUSD, ccy)}
                </span>
                <TraceToSource sourceRef={c.sourceRef} />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Bot className="h-3.5 w-3.5 text-info" />
                  {agentName(c.agentId)} diagnosis
                  <ConfidenceChip score={c.confidence} showIcon={false} />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-foreground">
                  {c.diagnosis}
                </p>
              </div>
              <div className="rounded-lg border border-info/30 bg-info-subtle/40 p-3">
                <div className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wide text-info-foreground">
                  <Sparkles className="h-3.5 w-3.5" />
                  Suggested resolution
                </div>
                <p className="mt-1 text-xs leading-relaxed text-foreground">
                  {c.suggestedResolution}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* RIGHT — thread */}
        <Card className="lg:col-span-3">
          <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Conversation
            </CardTitle>
            <span className="text-2xs text-muted-foreground">
              {messages.length} messages · unified channels
            </span>
          </CardHeader>

          {/* Timeline */}
          <div className="max-h-[460px] space-y-3 overflow-y-auto p-4 scrollbar-thin">
            {messages.map((m) => {
              const meta = AUTHOR_META[m.authorType];
              const Icon = meta.icon;
              return (
                <div
                  key={m.id}
                  className={cn(
                    "rounded-lg border p-3",
                    m.draft
                      ? "border-dashed border-warn/50 bg-warn-subtle/30"
                      : m.direction === "outbound"
                      ? "border-border bg-primary/[0.04]"
                      : "border-border bg-card"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-md",
                        meta.cls
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-semibold">{m.author}</span>
                    <Badge variant={meta.badge}>{m.authorType}</Badge>
                    <ChannelChip channel={m.channel} />
                    <span className="ml-auto text-2xs text-muted-foreground">
                      {m.direction === "outbound" ? "→ " : "← "}
                      {m.timeLabel}
                    </span>
                  </div>
                  {m.subject && (
                    <div className="mt-1.5 text-xs font-medium">{m.subject}</div>
                  )}
                  <p className="mt-1 text-xs leading-relaxed text-foreground">
                    {m.body}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Composer */}
          {c.status !== "resolved" && (
            <div className="border-t border-border/70 p-3">
              {c.agentDraft && (
                <div className="mb-2 flex items-center justify-between rounded-md border border-dashed border-info/40 bg-info-subtle/40 px-2.5 py-1.5">
                  <span className="flex items-center gap-1.5 text-2xs text-info-foreground">
                    <Bot className="h-3.5 w-3.5" />
                    {agentName(c.agentId)} drafted a {c.agentDraft.channel.toLowerCase()} — ready for review
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 gap-1 px-2 text-2xs"
                    onClick={useAgentDraft}
                  >
                    <Wand2 className="h-3 w-3" />
                    Use agent draft
                  </Button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Select value={channel} onValueChange={(v) => setChannel(v as Channel)}>
                  <SelectTrigger className="h-8 w-36 shrink-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CHANNELS.map((ch) => (
                      <SelectItem key={ch} value={ch}>
                        {ch}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {aboveMateriality && (
                  <span className="inline-flex items-center gap-1 rounded bg-warn-subtle px-1.5 py-0.5 text-2xs font-medium text-warn-foreground">
                    <ShieldAlert className="h-3 w-3" />
                    Four-eyes
                  </span>
                )}
              </div>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={3}
                placeholder={`Write a ${channel.toLowerCase()} to ${c.counterparty}…`}
                className="mt-2 w-full resize-y rounded-md border border-input bg-card p-2.5 text-xs leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="mt-2 flex items-center justify-between">
                <span className="text-2xs text-muted-foreground">
                  Channels are mocked (integration layer) — no real send.
                </span>
                <Button size="sm" onClick={send} disabled={!draft.trim() || sending}>
                  <Send className="h-3.5 w-3.5" />
                  {aboveMateriality ? "Approve & send" : "Send"}
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* FOOTER — decision log */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Decision Log
          </CardTitle>
          <button
            onClick={() => navigate("/control")}
            className="flex items-center gap-1 text-2xs font-medium text-primary hover:underline"
          >
            <GitBranch className="h-3 w-3" />
            Mirrored in Control Plane
          </button>
        </CardHeader>
        <div className="divide-y divide-border/60">
          {log.map((e, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-2">
              <span className="w-28 shrink-0 text-2xs tabular-nums text-muted-foreground">
                {e.timeLabel}
              </span>
              <span className="w-40 shrink-0 text-xs font-medium">{e.action}</span>
              <span className="flex-1 truncate text-2xs text-muted-foreground">
                {e.detail}
              </span>
              <span className="shrink-0 text-2xs text-muted-foreground">
                {e.actor}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
