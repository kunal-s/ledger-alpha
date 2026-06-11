import { cn } from "@/lib/utils";
import { SOURCE_INSTANCES, type SourceInstance } from "@/data/dataLayer";
import { AGENTS } from "@/data/agents";

interface GoldenSourceMapProps {
  sources?: SourceInstance[];
  className?: string;
}

// Calm neutral strokes; state color (amber) ONLY for drift.
const C = {
  stroke: "hsl(216 14% 80%)",
  strokeSoft: "hsl(216 14% 86%)",
  drift: "hsl(36 92% 44%)",
  node: "#ffffff",
  nodeBorder: "hsl(216 16% 88%)",
  text: "hsl(222 24% 20%)",
  muted: "hsl(220 12% 48%)",
  primary: "hsl(234 52% 46%)",
  primarySoft: "hsl(234 52% 96%)",
  bandFill: "hsl(214 30% 97%)",
  bandBorder: "hsl(216 16% 86%)",
};

const VB_W = 1100;
const VB_H = 560;

// Source column
const SRC_X = 24;
const SRC_W = 152;
const SRC_TOP = 72;
const SRC_STEP = 36;
const SRC_H = 27;

// Harmonization band
const MDG_X = 304;
const MDG_W = 104;
const MDG_TOP = 66;
const MDG_H = 432;

// Canonical (golden source) node
const CAN_X = 486;
const CAN_W = 184;
const CAN_Y = 198;
const CAN_H = 172;
const CAN_CX = CAN_X + CAN_W / 2;
const CAN_CY = CAN_Y + CAN_H / 2;

// Agents column
const AG_X = 900;
const AG_W = 176;
const AG_TOP = 60;
const AG_STEP = 50;
const AG_H = 34;

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const mx = (x1 + x2) / 2;
  return `M ${x1},${y1} C ${mx},${y1} ${mx},${y2} ${x2},${y2}`;
}

export function GoldenSourceMap({
  sources = SOURCE_INSTANCES,
  className,
}: GoldenSourceMapProps) {
  const agents = AGENTS;

  return (
    <div className={cn("w-full overflow-x-auto", className)}>
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className="h-auto w-full min-w-[860px]"
        role="img"
        aria-label="Golden source semantic map: source ERP instances harmonized through SAP MDG into a canonical model consumed by agents"
      >
        <style>{`
          .gsm-path { stroke-dasharray: 1; stroke-dashoffset: 1; animation: gsm-draw 0.9s ease forwards; }
          .gsm-node { opacity: 0; animation: gsm-pop 0.5s ease forwards; }
          @keyframes gsm-draw { to { stroke-dashoffset: 0; } }
          @keyframes gsm-pop { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: translateX(0); } }
          @keyframes gsm-flow { to { stroke-dashoffset: -12; } }
          .gsm-flow { stroke-dasharray: 2 6; animation: gsm-flow 1.1s linear infinite; }
          @media (prefers-reduced-motion: reduce) {
            .gsm-path, .gsm-node, .gsm-flow { animation: none !important; opacity: 1 !important; stroke-dashoffset: 0 !important; }
          }
        `}</style>

        {/* Column headers */}
        {[
          { x: SRC_X + SRC_W / 2, t: "SOURCE SYSTEMS", s: `${sources.length} ERP instances` },
          { x: MDG_X + MDG_W / 2, t: "HARMONIZATION", s: "SAP MDG" },
          { x: CAN_CX, t: "GOLDEN SOURCE", s: "Canonical model" },
          { x: AG_X + AG_W / 2, t: "CONSUMED BY", s: `${agents.length} agents` },
        ].map((h) => (
          <g key={h.t}>
            <text
              x={h.x}
              y={34}
              textAnchor="middle"
              fontSize={11}
              fontWeight={600}
              letterSpacing={0.6}
              fill={C.muted}
            >
              {h.t}
            </text>
            <text x={h.x} y={48} textAnchor="middle" fontSize={9} fill={C.muted}>
              {h.s}
            </text>
          </g>
        ))}

        {/* Flow lines: source -> MDG band */}
        {sources.map((s, i) => {
          const sy = SRC_TOP + i * SRC_STEP + SRC_H / 2;
          const ty = MDG_TOP + 22 + (i * (MDG_H - 44)) / (sources.length - 1);
          return (
            <path
              key={`l-src-${s.id}`}
              className="gsm-path"
              d={bezier(SRC_X + SRC_W, sy, MDG_X, ty)}
              fill="none"
              stroke={s.drift ? C.drift : C.stroke}
              strokeWidth={s.drift ? 1.6 : 1.1}
              pathLength={1}
              style={{ animationDelay: `${0.1 + i * 0.04}s` }}
            />
          );
        })}

        {/* Flow lines: MDG band -> canonical */}
        {[150, 210, 284, 358, 418].map((y, i) => (
          <path
            key={`l-mdg-${i}`}
            className="gsm-path"
            d={bezier(MDG_X + MDG_W, y, CAN_X, CAN_CY)}
            fill="none"
            stroke={C.stroke}
            strokeWidth={1.2}
            pathLength={1}
            style={{ animationDelay: `${0.6 + i * 0.05}s` }}
          />
        ))}

        {/* Flow lines: canonical -> agents */}
        {agents.map((a, i) => {
          const ay = AG_TOP + i * AG_STEP + AG_H / 2;
          return (
            <path
              key={`l-ag-${a.id}`}
              className="gsm-path"
              d={bezier(CAN_X + CAN_W, CAN_CY, AG_X, ay)}
              fill="none"
              stroke={C.stroke}
              strokeWidth={1.1}
              pathLength={1}
              style={{ animationDelay: `${0.9 + i * 0.04}s` }}
            />
          );
        })}

        {/* Animated flow pulse along the spine (subtle motion) */}
        <path
          className="gsm-flow"
          d={bezier(MDG_X + MDG_W, CAN_CY, CAN_X, CAN_CY)}
          fill="none"
          stroke={C.primary}
          strokeWidth={1.4}
          opacity={0.5}
        />

        {/* Harmonization band */}
        <g className="gsm-node" style={{ animationDelay: "0.45s" }}>
          <rect
            x={MDG_X}
            y={MDG_TOP}
            width={MDG_W}
            height={MDG_H}
            rx={12}
            fill={C.bandFill}
            stroke={C.bandBorder}
          />
          <text
            x={MDG_X + MDG_W / 2}
            y={CAN_CY - 18}
            textAnchor="middle"
            fontSize={14}
            fontWeight={700}
            fill={C.text}
          >
            SAP
          </text>
          <text
            x={MDG_X + MDG_W / 2}
            y={CAN_CY}
            textAnchor="middle"
            fontSize={14}
            fontWeight={700}
            fill={C.text}
          >
            MDG
          </text>
          <text
            x={MDG_X + MDG_W / 2}
            y={CAN_CY + 18}
            textAnchor="middle"
            fontSize={9}
            fill={C.muted}
          >
            Harmonization
          </text>
          <text
            x={MDG_X + MDG_W / 2}
            y={CAN_CY + 40}
            textAnchor="middle"
            fontSize={13}
            fontWeight={700}
            fill={C.primary}
          >
            98.6%
          </text>
        </g>

        {/* Source nodes */}
        {sources.map((s, i) => {
          const y = SRC_TOP + i * SRC_STEP;
          return (
            <g
              key={s.id}
              className="gsm-node"
              style={{ animationDelay: `${i * 0.035}s` }}
            >
              <rect
                x={SRC_X}
                y={y}
                width={SRC_W}
                height={SRC_H}
                rx={6}
                fill={C.node}
                stroke={s.drift ? C.drift : C.nodeBorder}
                strokeWidth={s.drift ? 1.4 : 1}
              />
              <text
                x={SRC_X + 10}
                y={y + 12}
                fontSize={10.5}
                fontWeight={600}
                fill={C.text}
                style={{ fontFamily: "ui-monospace, monospace" }}
              >
                {s.id}
              </text>
              <text x={SRC_X + 10} y={y + 22} fontSize={8} fill={C.muted}>
                {s.region}
              </text>
              <text
                x={SRC_X + SRC_W - 8}
                y={y + 17}
                textAnchor="end"
                fontSize={8}
                fontWeight={600}
                fill={C.muted}
                style={{ fontFamily: "ui-monospace, monospace" }}
              >
                {s.short}
              </text>
              {s.drift && (
                <circle cx={SRC_X + SRC_W - 3} cy={y + 3} r={3} fill={C.drift} />
              )}
            </g>
          );
        })}

        {/* Canonical golden-source node */}
        <g className="gsm-node" style={{ animationDelay: "0.75s" }}>
          <rect
            x={CAN_X}
            y={CAN_Y}
            width={CAN_W}
            height={CAN_H}
            rx={14}
            fill={C.primarySoft}
            stroke={C.primary}
            strokeWidth={1.6}
          />
          <rect
            x={CAN_X + 16}
            y={CAN_Y + 16}
            width={86}
            height={18}
            rx={9}
            fill={C.primary}
          />
          <text
            x={CAN_X + 16 + 43}
            y={CAN_Y + 28}
            textAnchor="middle"
            fontSize={8.5}
            fontWeight={700}
            letterSpacing={0.5}
            fill="#fff"
          >
            GOLDEN SOURCE
          </text>
          <text
            x={CAN_X + 16}
            y={CAN_Y + 58}
            fontSize={13}
            fontWeight={700}
            fill={C.text}
          >
            Canonical Entity
          </text>
          <text
            x={CAN_X + 16}
            y={CAN_Y + 76}
            fontSize={13}
            fontWeight={700}
            fill={C.text}
          >
            &amp; Account Model
          </text>
          <line
            x1={CAN_X + 16}
            y1={CAN_Y + 92}
            x2={CAN_X + CAN_W - 16}
            y2={CAN_Y + 92}
            stroke={C.bandBorder}
          />
          {[
            "1,184 canonical accounts",
            "214 legal entities",
            "IFRS spine · GAAP overlays",
          ].map((t, i) => (
            <text
              key={t}
              x={CAN_X + 16}
              y={CAN_Y + 110 + i * 16}
              fontSize={9.5}
              fill={C.muted}
            >
              {t}
            </text>
          ))}
        </g>

        {/* Agent nodes */}
        {agents.map((a, i) => {
          const y = AG_TOP + i * AG_STEP;
          return (
            <g
              key={a.id}
              className="gsm-node"
              style={{ animationDelay: `${0.95 + i * 0.04}s` }}
            >
              <rect
                x={AG_X}
                y={y}
                width={AG_W}
                height={AG_H}
                rx={7}
                fill={C.node}
                stroke={C.nodeBorder}
              />
              <circle cx={AG_X + 16} cy={y + AG_H / 2} r={4} fill={C.primary} />
              <text
                x={AG_X + 30}
                y={y + 15}
                fontSize={10.5}
                fontWeight={600}
                fill={C.text}
              >
                {a.fullName}
              </text>
              <text x={AG_X + 30} y={y + 26} fontSize={8} fill={C.muted}>
                {a.domain}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
