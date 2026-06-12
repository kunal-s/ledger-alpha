import { useNavigate } from "react-router-dom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfidenceChip } from "@/components/vocab";
import { useCurrencyStore } from "@/lib/stores";
import { fmtMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ResultTable as ResultTableData } from "@/data/copilot";

/** Compact, grounded result table — rows deep-link to their detail record. */
export function ResultTable({ data }: { data: ResultTableData }) {
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();

  return (
    <div className="mt-2.5 overflow-hidden rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            {data.columns.map((col) => (
              <TableHead
                key={col.key}
                className={cn(
                  "h-8 text-2xs",
                  col.align === "right" && "text-right"
                )}
              >
                {col.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.rows.map((row, i) => (
            <TableRow
              key={i}
              onClick={row.to ? () => navigate(row.to!) : undefined}
              className={cn(row.to && "cursor-pointer")}
            >
              {data.columns.map((col) => {
                const v = row.cells[col.key];
                return (
                  <TableCell
                    key={col.key}
                    className={cn(
                      "py-1.5 text-2xs",
                      col.align === "right" && "text-right tnum",
                      col.key === "pair" && "font-mono font-medium"
                    )}
                  >
                    {col.kind === "money" ? (
                      fmtMoney(Number(v), ccy)
                    ) : col.kind === "conf" ? (
                      <ConfidenceChip score={Number(v)} showIcon={false} />
                    ) : (
                      String(v)
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {data.caption && (
        <div className="border-t border-border/60 bg-muted/30 px-3 py-1.5 text-2xs text-muted-foreground">
          {data.caption}
        </div>
      )}
    </div>
  );
}
