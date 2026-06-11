import { useState } from "react";
import { PageHeader } from "@/components/vocab";
import { MaturityBadge, ModelChip } from "@/components/agents/AgentBits";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { AGENTS } from "@/data/agents";
import { SEGMENTS } from "@/data/entities";
import { PEOPLE } from "@/data/people";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  Wrench,
  Cpu,
  Sparkles,
  ShieldAlert,
  Rocket,
  Check,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

const AUTONOMY = ["Suggest only", "Auto below threshold", "Full autonomy"];

function Labeled({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="text-xs font-medium">{label}</label>
      {hint && <p className="mt-0.5 text-2xs text-muted-foreground">{hint}</p>}
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

export function AgentStudio() {
  const [agentId, setAgentId] = useState(AGENTS[4].id); // AC-02 (Piloting)
  const agent = AGENTS.find((a) => a.id === agentId)!;

  const [segments, setSegments] = useState<string[]>(["CMT", "CIN"]);
  const [autoBelow, setAutoBelow] = useState("250000");
  const [escalateAbove, setEscalateAbove] = useState("1000000");
  const [escalateTo, setEscalateTo] = useState("P-001");
  const [model, setModel] = useState(agent.model);
  const [autonomy, setAutonomy] = useState(AUTONOMY[1]);
  const [canary, setCanary] = useState("10");

  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState(1);

  const toggleSeg = (code: string) =>
    setSegments((s) =>
      s.includes(code) ? s.filter((x) => x !== code) : [...s, code]
    );

  const selectAgent = (id: string) => {
    setAgentId(id);
    setModel(AGENTS.find((a) => a.id === id)!.model);
  };

  const deploy = () => {
    setWizardOpen(false);
    setStep(1);
    toast("Deployed to pilot", {
      description: `${agent.fullName} deployed to a ${canary}% canary across ${segments.join(", ")} — escalating above the configured threshold.`,
      tone: "ok",
    });
  };

  const reviewers = PEOPLE.filter((p) => !p.external);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Agent Studio"
        description="Author and govern an agent's behavior — scope, materiality thresholds, escalation path and model — then deploy to a controlled pilot."
        icon={<Wrench className="h-5 w-5" />}
        actions={
          <Button onClick={() => setWizardOpen(true)}>
            <Rocket className="h-4 w-4" />
            Deploy to pilot
          </Button>
        }
      />

      {/* Agent picker */}
      <div className="flex flex-wrap items-center gap-1.5">
        {AGENTS.map((a) => (
          <button
            key={a.id}
            onClick={() => selectAgent(a.id)}
            className={cn(
              "rounded-md border px-2 py-1 text-xs font-medium transition-colors",
              agentId === a.id
                ? "border-primary/30 bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            {a.id} {a.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Config form */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {agent.fullName} · Configuration
            </CardTitle>
            <div className="flex items-center gap-2">
              <MaturityBadge maturity={agent.maturity} />
              <ModelChip model={model} />
            </div>
          </CardHeader>
          <div className="space-y-5 p-4">
            <Labeled
              label="Scope — segments"
              hint="Which segments' entities this agent may act on."
            >
              <div className="flex flex-wrap gap-1.5">
                {SEGMENTS.map((s) => (
                  <button
                    key={s.code}
                    onClick={() => toggleSeg(s.code)}
                    className={cn(
                      "rounded-md border px-2 py-1 text-2xs font-medium transition-colors",
                      segments.includes(s.code)
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {segments.includes(s.code) && (
                      <Check className="mr-1 inline h-3 w-3" />
                    )}
                    {s.name}
                  </button>
                ))}
              </div>
            </Labeled>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Labeled
                label="Auto-apply below (USD)"
                hint="Acts autonomously under this amount."
              >
                <Input
                  value={autoBelow}
                  onChange={(e) => setAutoBelow(e.target.value)}
                  inputMode="numeric"
                />
              </Labeled>
              <Labeled
                label="Escalate above (USD)"
                hint="Hard escalation to a human above this amount."
              >
                <Input
                  value={escalateAbove}
                  onChange={(e) => setEscalateAbove(e.target.value)}
                  inputMode="numeric"
                />
              </Labeled>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Labeled label="Escalation path" hint="Who receives escalations.">
                <Select value={escalateTo} onValueChange={setEscalateTo}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {reviewers.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} · {p.role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Labeled>
              <Labeled label="Autonomy level">
                <Select value={autonomy} onValueChange={setAutonomy}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AUTONOMY.map((a) => (
                      <SelectItem key={a} value={a}>
                        {a}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Labeled>
            </div>

            <Labeled label="Model" hint="Inference tier for this agent.">
              <div className="flex gap-2">
                {(["SLM fine-tune", "Claude fallback"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setModel(m)}
                    className={cn(
                      "flex flex-1 items-center gap-2 rounded-lg border p-3 text-left transition-colors",
                      model === m
                        ? "border-primary/40 bg-primary/5"
                        : "border-border hover:bg-accent/40"
                    )}
                  >
                    {m === "SLM fine-tune" ? (
                      <Cpu className="h-4 w-4 text-ok-foreground" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-info" />
                    )}
                    <div>
                      <div className="text-xs font-medium">{m}</div>
                      <div className="text-2xs text-muted-foreground">
                        {m === "SLM fine-tune"
                          ? "Per-segment · VPC"
                          : "Claude on Bedrock"}
                      </div>
                    </div>
                    {model === m && (
                      <Check className="ml-auto h-4 w-4 text-primary" />
                    )}
                  </button>
                ))}
              </div>
            </Labeled>
          </div>
        </Card>

        {/* Summary */}
        <Card>
          <CardHeader className="border-b border-border/70 py-2.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Effective Policy
            </CardTitle>
          </CardHeader>
          <div className="space-y-3 p-4 text-sm">
            {[
              ["Scope", `${segments.length} segments`],
              ["Auto-apply", `< USD ${Number(autoBelow).toLocaleString()}`],
              ["Escalate", `> USD ${Number(escalateAbove).toLocaleString()}`],
              ["Escalate to", PEOPLE.find((p) => p.id === escalateTo)?.name ?? "—"],
              ["Autonomy", autonomy],
              ["Model", model],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between">
                <span className="text-muted-foreground">{k}</span>
                <span className="font-medium">{v}</span>
              </div>
            ))}
            <div className="flex items-start gap-2 rounded-md border border-warn/30 bg-warn-subtle/40 p-2.5 text-2xs text-warn-foreground">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Changes deploy to a pilot canary first and are logged to the Control
              Plane. This agent is a governed user in the SoD matrix.
            </div>
          </div>
        </Card>
      </div>

      {/* Deploy wizard */}
      <Dialog
        open={wizardOpen}
        onOpenChange={(o) => {
          setWizardOpen(o);
          if (!o) setStep(1);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deploy {agent.id} to pilot</DialogTitle>
            <DialogDescription>Step {step} of 3</DialogDescription>
          </DialogHeader>

          {/* Step indicator */}
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={cn(
                  "h-1 flex-1 rounded-full",
                  s <= step ? "bg-primary" : "bg-secondary"
                )}
              />
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-2 text-sm">
              <div className="font-medium">Review configuration</div>
              <div className="space-y-1.5 rounded-lg border border-border p-3 text-xs">
                <Row k="Agent" v={agent.fullName} />
                <Row k="Scope" v={segments.join(", ") || "—"} />
                <Row k="Auto-apply below" v={`USD ${Number(autoBelow).toLocaleString()}`} />
                <Row k="Escalate above" v={`USD ${Number(escalateAbove).toLocaleString()}`} />
                <Row k="Model" v={model} />
              </div>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-3 text-sm">
              <div className="font-medium">Guardrails & canary</div>
              <Labeled
                label="Canary traffic (%)"
                hint="Share of eligible work routed to the pilot. The rest stays on the current path."
              >
                <Input
                  value={canary}
                  onChange={(e) => setCanary(e.target.value)}
                  inputMode="numeric"
                />
              </Labeled>
              <div className="rounded-md border border-border bg-muted/30 p-2.5 text-2xs text-muted-foreground">
                Shadow comparison runs against the incumbent; promotions require a
                green eval and an override rate below the agent's current rate.
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-2 text-sm">
              <div className="font-medium">Confirm deployment</div>
              <p className="text-xs text-muted-foreground">
                Deploy {agent.fullName} to a{" "}
                <span className="font-medium text-foreground">{canary}%</span>{" "}
                canary across {segments.join(", ")}. The change is logged to the
                Control Plane and reversible.
              </p>
            </div>
          )}

          <DialogFooter>
            {step > 1 && (
              <Button variant="outline" onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
            )}
            {step < 3 ? (
              <Button onClick={() => setStep((s) => s + 1)}>
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={deploy}>
                <Rocket className="h-4 w-4" />
                Deploy to pilot
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium">{v}</span>
    </div>
  );
}
