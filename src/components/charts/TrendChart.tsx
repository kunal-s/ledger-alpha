import {
  Area,
  AreaChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
// Minimal point shape so any {day,value} series (trends, override rates, …)
// can be charted. Extra fields (iso, etc.) are allowed.
export interface ChartPoint {
  day: string;
  value: number;
}

const TONE: Record<string, string> = {
  ok: "hsl(152 56% 36%)",
  warn: "hsl(36 92% 44%)",
  danger: "hsl(0 72% 48%)",
  info: "hsl(214 84% 50%)",
  primary: "hsl(234 52% 46%)",
};

interface TrendChartProps {
  data: ChartPoint[];
  tone?: keyof typeof TONE;
  type?: "area" | "line";
  height?: number;
  valueFormatter?: (v: number) => string;
  domain?: [number | "auto", number | "auto"];
}

function ChartTooltip({
  active,
  payload,
  valueFormatter,
}: {
  active?: boolean;
  payload?: { payload: ChartPoint; value: number }[];
  valueFormatter?: (v: number) => string;
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs shadow-md">
      <div className="font-medium text-foreground">{p.payload.day}</div>
      <div className="mt-0.5 tnum text-muted-foreground">
        {valueFormatter ? valueFormatter(p.value) : p.value}
      </div>
    </div>
  );
}

export function TrendChart({
  data,
  tone = "primary",
  type = "area",
  height = 140,
  valueFormatter,
  domain = ["auto", "auto"],
}: TrendChartProps) {
  const color = TONE[tone];
  const gid = `trend-${tone}`;

  return (
    <ResponsiveContainer width="100%" height={height}>
      {type === "area" ? (
        <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.16} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="day"
            tick={{ fontSize: 10, fill: "hsl(220 12% 46%)" }}
            tickLine={false}
            axisLine={false}
            interval={6}
            minTickGap={20}
          />
          <YAxis
            width={34}
            tick={{ fontSize: 10, fill: "hsl(220 12% 46%)" }}
            tickLine={false}
            axisLine={false}
            domain={domain}
            tickFormatter={(v) => (valueFormatter ? valueFormatter(v) : `${v}`)}
          />
          <Tooltip
            content={<ChartTooltip valueFormatter={valueFormatter} />}
            cursor={{ stroke: "hsl(216 16% 80%)", strokeWidth: 1 }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.75}
            fill={`url(#${gid})`}
            dot={false}
            activeDot={{ r: 3, strokeWidth: 0 }}
          />
        </AreaChart>
      ) : (
        <LineChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <XAxis
            dataKey="day"
            tick={{ fontSize: 10, fill: "hsl(220 12% 46%)" }}
            tickLine={false}
            axisLine={false}
            interval={6}
            minTickGap={20}
          />
          <YAxis
            width={34}
            tick={{ fontSize: 10, fill: "hsl(220 12% 46%)" }}
            tickLine={false}
            axisLine={false}
            domain={domain}
            tickFormatter={(v) => (valueFormatter ? valueFormatter(v) : `${v}`)}
          />
          <Tooltip
            content={<ChartTooltip valueFormatter={valueFormatter} />}
            cursor={{ stroke: "hsl(216 16% 80%)", strokeWidth: 1 }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.75}
            dot={false}
            activeDot={{ r: 3, strokeWidth: 0 }}
          />
        </LineChart>
      )}
    </ResponsiveContainer>
  );
}
