import { PageHeader } from "@/components/vocab";
import { Card } from "@/components/ui/card";
import { Construction } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface PlaceholderProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
}

/**
 * Generic placeholder for routes whose feature content is built in a
 * later prompt (Prompts 2…N). Renders just the PageHeader per A5.
 */
export function Placeholder({ title, description, icon: Icon }: PlaceholderProps) {
  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={description}
        icon={Icon ? <Icon className="h-5 w-5" /> : undefined}
      />
      <Card className="flex flex-col items-center justify-center gap-2 border-dashed py-16 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
          <Construction className="h-5 w-5" />
        </div>
        <div className="text-sm font-medium text-foreground">
          {title} — coming up
        </div>
        <div className="max-w-md text-xs text-muted-foreground">
          This section is registered in the shell and will be built out in a
          later prompt using its A7 spec, A6 data and A8 checklist.
        </div>
      </Card>
    </div>
  );
}
