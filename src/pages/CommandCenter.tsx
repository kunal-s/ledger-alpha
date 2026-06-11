import { PageHeader } from "@/components/vocab";
import { Card } from "@/components/ui/card";
import { LayoutDashboard, ArrowRight } from "lucide-react";
import { PRIMARY_PERSON } from "@/data/people";

/**
 * Command Center — landing surface. Built as a placeholder in Prompt 0;
 * Prompt 1 fills it as the reference implementation of the visual language.
 */
export function CommandCenter() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Command Center"
        description={`Good morning, ${PRIMARY_PERSON.name.split(" ")[0]}. Group close P06 FY26 is on working day 3.`}
        icon={<LayoutDashboard className="h-5 w-5" />}
      />
      <Card className="flex flex-col items-center justify-center gap-2 border-dashed py-16 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <LayoutDashboard className="h-5 w-5" />
        </div>
        <div className="text-sm font-medium text-foreground">
          Command Center — reference build lands in Prompt 1
        </div>
        <div className="max-w-md text-xs text-muted-foreground">
          The foundation is in place: app shell, design tokens, stores, seeded
          world and the component vocabulary. Prompt 1 assembles them here into
          the canonical dashboard.
        </div>
        <div className="mt-2 inline-flex items-center gap-1.5 text-2xs font-medium text-primary">
          Foundation ready <ArrowRight className="h-3 w-3" />
        </div>
      </Card>
    </div>
  );
}
