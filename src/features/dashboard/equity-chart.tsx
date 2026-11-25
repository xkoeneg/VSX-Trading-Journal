import type { ReactElement } from "react";
import {
  Area,
  AreaChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EquityTooltip } from "@/features/dashboard/equity-tooltip";
import { splitOffset } from "@/lib/equity-chart";
import { formatUsd } from "@/lib/format";
import type { TradeEquityPoint } from "@/types/trading";

/** Show a dot on every trade while there are few enough for them not to crowd the line. */
const MAX_DOTS = 40;
const PROFIT = "var(--profit)";
const LOSS = "var(--loss)";

interface DotArgs {
  cx?: number;
  cy?: number;
  index?: number;
  payload?: TradeEquityPoint;
}

/**
 * The equity curve. A dashed line marks the starting balance (`base`): the curve is green while it
 * is above it and red while it is below, split exactly where it crosses. `target` (a single
 * account's profit target) adds a second line. A line only shows while it is inside the chart.
 */
export function EquityChart({
  data,
  base,
  target,
}: {
  data: TradeEquityPoint[];
  /** Starting balance of the account(s) shown. */
  base: number;
  /** Profit-target balance, or null. */
  target: number | null;
}) {
  // Pad the y-axis in proportion to the data, so a $5k account isn't flattened by a fixed margin.
  const values = data.map((p) => p.equity);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = (max - min) * 0.1 || Math.abs(max) * 0.01 || 1;
  const lo = min - pad;
  const hi = max + pad;

  // The area is filled between the curve and the base line (kept inside the chart).
  const areaBase = Math.min(hi, Math.max(lo, base));
  // Gradients are laid over each shape's own box, so each gets its own split point.
  const strokeSplit = splitOffset(max, min, base);
  const fillSplit = splitOffset(Math.max(max, areaBase), Math.min(min, areaBase), areaBase);

  const colorOf = (equity: number) => (equity >= base ? PROFIT : LOSS);
  const dot = (props: unknown): ReactElement<SVGElement> => {
    const { cx, cy, index, payload } = props as DotArgs;
    if (cx === undefined || cy === undefined || !payload) return <g key={index} />;
    return <circle key={index} cx={cx} cy={cy} r={2.5} fill={colorOf(payload.equity)} />;
  };
  const activeDot = (props: unknown): ReactElement<SVGElement> => {
    const { cx, cy, payload } = props as DotArgs;
    if (cx === undefined || cy === undefined || !payload) return <g />;
    return (
      <circle
        cx={cx}
        cy={cy}
        r={4}
        fill={colorOf(payload.equity)}
        stroke="var(--background)"
        strokeWidth={2}
      />
    );
  };
  const lineLabel = (value: string, position: "insideTopRight" | "insideBottomRight") => ({
    value,
    position,
    fill: "var(--muted-foreground)",
    fontSize: 11,
  });

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ left: 8, right: 8, top: 4, bottom: 0 }}>
        <defs>
          <linearGradient id="equity-stroke" x1="0" y1="0" x2="0" y2="1">
            <stop offset={strokeSplit} stopColor={PROFIT} />
            <stop offset={strokeSplit} stopColor={LOSS} />
          </linearGradient>
          <linearGradient id="equity-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset={0} stopColor={PROFIT} stopOpacity={0.35} />
            <stop offset={fillSplit} stopColor={PROFIT} stopOpacity={0} />
            <stop offset={fillSplit} stopColor={LOSS} stopOpacity={0} />
            <stop offset={1} stopColor={LOSS} stopOpacity={0.35} />
          </linearGradient>
        </defs>
        <XAxis
          dataKey="index"
          tickLine={false}
          axisLine={false}
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          tickFormatter={(i: number) => data[i]?.date ?? ""}
          minTickGap={32}
        />
        <YAxis hide domain={[lo, hi]} />
        <Tooltip
          cursor={{ stroke: "var(--border)" }}
          content={({ active, payload }) => {
            const point = active
              ? (payload?.[0]?.payload as TradeEquityPoint | undefined)
              : undefined;
            return point ? <EquityTooltip point={point} /> : null;
          }}
        />
        <Area
          type="monotone"
          dataKey="equity"
          baseValue={areaBase}
          stroke="url(#equity-stroke)"
          strokeWidth={2}
          fill="url(#equity-fill)"
          dot={data.length <= MAX_DOTS ? dot : false}
          activeDot={activeDot}
        />
        <ReferenceLine
          y={base}
          ifOverflow="discard"
          stroke="var(--muted-foreground)"
          strokeDasharray="4 4"
          label={lineLabel(`Start ${formatUsd(base)}`, "insideBottomRight")}
        />
        {target !== null && (
          <ReferenceLine
            y={target}
            ifOverflow="discard"
            stroke="var(--chart-2)"
            strokeDasharray="4 4"
            label={lineLabel(`Target ${formatUsd(target)}`, "insideTopRight")}
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}
