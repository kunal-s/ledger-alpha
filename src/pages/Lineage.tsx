import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/vocab";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FIGURES } from "@/data/lineage";
import { fmtMoney } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import {
  GitBranch,
  Search,
  ArrowRight,
  FileSearch,
  Sparkles,
} from "lucide-react";

const STATEMENTS = ["Balance Sheet", "Income Statement", "Notes"] as const;

export function Lineage() {
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const [q, setQ] = useState("");

  const filtered = useMemo(
    () =>
      FIGURES.filter(
        (f) =>
          q === "" ||
          f.label.toLowerCase().includes(q.toLowerCase()) ||
          f.note.toLowerCase().includes(q.toLowerCase()) ||
          f.account.toLowerCase().includes(q.toLowerCase()) ||
          f.standard.toLowerCase().includes(q.toLowerCase())
      ),
    [q]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Lineage"
        description="Trace any disclosed number back to the source transaction — disclosed note → consolidated figure → entity journal → source document, in seconds."
        icon={<GitBranch className="h-5 w-5" />}
      />

      {/* Trace any number */}
      <Card className="p-5">
        <div className="flex items-center gap-2 text-2xs font-semibold uppercase tracking-wide text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          Trace any number
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Select a disclosed figure from the statutory accounts to walk its full
          lineage.
        </p>
        <div className="relative mt-3 max-w-xl">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search disclosed figures — e.g. Revenue, Note 12, Lease liabilities…"
            className="h-10 pl-9 text-sm"
          />
        </div>
      </Card>

      {/* Figures grouped by statement */}
      {STATEMENTS.map((stmt) => {
        const items = filtered.filter((f) => f.statement === stmt);
        if (!items.length) return null;
        return (
          <div key={stmt}>
            <div className="mb-2 flex items-center gap-2 text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
              <FileSearch className="h-3.5 w-3.5" />
              {stmt}
              <span className="font-normal">· {items.length}</span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {items.map((f) => (
                <Card
                  key={f.id}
                  onClick={() => navigate(`/lineage/${f.id}`)}
                  className="group cursor-pointer p-4 transition-shadow hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-2xs text-muted-foreground">
                        <span className="rounded bg-secondary px-1.5 py-0.5 font-medium">
                          {f.note}
                        </span>
                        <span>{f.standard}</span>
                      </div>
                      <div className="mt-1.5 text-sm font-medium leading-tight">
                        {f.label}
                      </div>
                      <div className="mt-0.5 font-mono text-2xs text-muted-foreground">
                        {f.account}
                      </div>
                    </div>
                    <GitBranch className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-2.5">
                    <span className="text-sm font-semibold tnum">
                      {fmtMoney(f.valueUSD, ccy)}
                    </span>
                    <span className="flex items-center gap-1 text-2xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                      Trace lineage
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        );
      })}

      {!filtered.length && (
        <Card className="py-12 text-center text-sm text-muted-foreground">
          No disclosed figures match "{q}".
        </Card>
      )}
    </div>
  );
}
