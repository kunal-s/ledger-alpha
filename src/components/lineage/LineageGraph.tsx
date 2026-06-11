import { cn } from "@/lib/utils";
import { compactNumber } from "@/lib/format";
import type { Lineage, LineageNode, LineageKind } from "@/data/lineage";

interface LineageGraphProps {
  lineage: Lineage;
  selectedId?: string;
  onSelect: (id: string) => void;
}

const C = {
  stroke: "hsl(216 14% 80%)",
  text: "hsl(222 24% 18%)",
  muted: "hsl(220 12% 48%)",
  node: "#ffffff",
  border: "hsl(216 16% 88%)",
  primary: "hsl(234 52% 46%)",
  primarySoft: "hsl(234 52% 97%)",
};

const KIND: Record<
  LineageKind,
  { label: string; dot: string; tint: string; col: number }
> = {
  disclosure: { label: "DISCLOSED NOTE", dot: "hsl(234 52% 46%)", tint: C.primarySoft, col: 0 },
  consolidated: { label: "CONSOLIDATED", dot: "hsl(214 84% 50%)", tint: "#ffffff", col: 1 },
  journal: { label: "ENTITY JOURNAL", dot: "hsl(152 56% 36%)", tint: "#ffffff", col: 2 },
  source: { label: "SOURCE DOCUMENT", dot: "hsl(220 12% 55%)", tint: "hsl(214 20% 98%)", col: 3 },
};

const COL_X = [24, 300, 560, 824];
const COL_W = [232, 210, 196, 212];
const NODE_H: Record<LineageKind, number> = {
  disclosure: 74,
  consolidated: 64,
  journal: 58,
  source: 50,
};

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const mx = (x1 + x2) / 2;
  return `M ${x1},${y1} C ${mx},${y1} ${mx},${y2} ${x2},${y2}`;
}

export function LineageGraph({
  lineage,
  selectedId,
  onSelect,
}: LineageGraphProps) {
  const { nodes, edges } = lineage;
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const childrenOf = (id: string) =>
    edges.filter((e) => e.from === id).map((e) => byId[e.to]);

  const sources = nodes.filter((n) => n.kind === "source");
  const top = 46;
  const step = 64;
  const cy: Record<string, number> = {};
  sources.forEach((n, i) => {
    cy[n.id] = top + 25 + i * step;
  });
  const centroid = (ns: LineageNode[]) =>
    ns.reduce((s, n) => s + cy[n.id], 0) / Math.max(1, ns.length);

  nodes
    .filter((n) => n.kind === "journal")
    .forEach((n) => (cy[n.id] = centroid(childrenOf(n.id))));
  nodes
    .filter((n) => n.kind === "consolidated")
    .forEach((n) => (cy[n.id] = centroid(childrenOf(n.id))));
  nodes
    .filter((n) => n.kind === "disclosure")
    .forEach((n) => (cy[n.id] = centroid(childrenOf(n.id))));

  const H = Math.max(360, top + 50 + sources.length * step);
  const VB_W = 1060;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${VB_W} ${H}`}
        className="h-auto w-full min-w-[900px]"
        role="img"
        aria-label="Lineage graph from disclosed note back to source document"
      >
        <style>{`
          .lng-path { stroke-dasharray: 1; stroke-dashoffset: 1; animation: lng-draw 0.8s ease forwards; }
          .lng-node { opacity: 0; animation: lng-pop 0.45s ease forwards; }
          @keyframes lng-draw { to { stroke-dashoffset: 0; } }
          @keyframes lng-pop { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
          @media (prefers-reduced-motion: reduce) {
            .lng-path, .lng-node { animation: none !important; opacity: 1 !important; stroke-dashoffset: 0 !important; }
          }
        `}</style>

        {/* Column headers */}
        {(["disclosure", "consolidated", "journal", "source"] as LineageKind[]).map(
          (k) => (
            <text
              key={k}
              x={COL_X[KIND[k].col] + COL_W[KIND[k].col] / 2}
              y={26}
              textAnchor="middle"
              fontSize={10}
              fontWeight={600}
              letterSpacing={0.5}
              fill={C.muted}
            >
              {KIND[k].label}
            </text>
          )
        )}

        {/* Edges */}
        {edges.map((e, i) => {
          const from = byId[e.from];
          const to = byId[e.to];
          const fc = KIND[from.kind].col;
          const tc = KIND[to.kind].col;
          const x1 = COL_X[fc] + COL_W[fc];
          const x2 = COL_X[tc];
          return (
            <path
              key={`${e.from}-${e.to}`}
              className="lng-path"
              d={bezier(x1, cy[e.from], x2, cy[e.to])}
              fill="none"
              stroke={C.stroke}
              strokeWidth={1.2}
              pathLength={1}
              style={{ animationDelay: `${0.15 + i * 0.05}s` }}
            />
          );
        })}

        {/* Nodes */}
        {nodes.map((n, i) => {
          const col = KIND[n.kind].col;
          const x = COL_X[col];
          const w = COL_W[col];
          const h = NODE_H[n.kind];
          const y = cy[n.id] - h / 2;
          const selected = n.id === selectedId;
          return (
            <g
              key={n.id}
              className="lng-node"
              style={{ animationDelay: `${0.1 + i * 0.04}s`, cursor: "pointer" }}
              onClick={() => onSelect(n.id)}
            >
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx={10}
                fill={selected ? C.primarySoft : KIND[n.kind].tint}
                stroke={selected ? C.primary : C.border}
                strokeWidth={selected ? 1.8 : 1}
              />
              <circle cx={x + 12} cy={y + 14} r={3} fill={KIND[n.kind].dot} />
              <text
                x={x + 22}
                y={y + 17}
                fontSize={7.5}
                fontWeight={600}
                letterSpacing={0.4}
                fill={C.muted}
              >
                {KIND[n.kind].label}
              </text>
              <text
                x={x + 12}
                y={y + 33}
                fontSize={n.kind === "disclosure" ? 11 : 10.5}
                fontWeight={600}
                fill={C.text}
                style={{ fontFamily: n.kind === "journal" || n.kind === "source" ? "ui-monospace, monospace" : "inherit" }}
              >
                {n.title.length > 30 ? n.title.slice(0, 29) + "…" : n.title}
              </text>
              <text x={x + 12} y={y + 46} fontSize={8.5} fill={C.muted}>
                {n.subtitle.length > 36 ? n.subtitle.slice(0, 35) + "…" : n.subtitle}
              </text>
              {n.valueUSD != null && (
                <text
                  x={x + w - 12}
                  y={y + h - 9}
                  textAnchor="end"
                  fontSize={10}
                  fontWeight={700}
                  fill={C.text}
                  style={{ fontFamily: "ui-monospace, monospace" }}
                >
                  USD {compactNumber(n.valueUSD)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
