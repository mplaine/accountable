import { Area, ComposedChart, Line, XAxis, YAxis } from "recharts";
import type { DashboardData } from "@/api";
import { month, shortMoney } from "@/lib/format";
import { useWidth } from "@/lib/useWidth";

const WON = "var(--color-won)";
const still = { type: "linear", isAnimationActive: false } as const;

/** The revenue won each month. A dashed line leads to the current month, because the month is not over. */
export function RevenueLine({ months }: { months: DashboardData["won_months"] }) {
  const [ref, width] = useWidth();
  const last = months.length - 1;
  const data = months.map((one, index) => ({
    ...one,
    past: index < last ? one.value : null,
    now: index >= last - 1 ? one.value : null,
  }));
  const step = width / months.length;
  // One letter of a value is 6.72 px wide. If the values are too wide for one row, every second value stands one row lower.
  const drop =
    Math.max(...months.map((one) => shortMoney(one.value).length)) * 6.72 > step - 4 ? 15 : 0;
  const label = `Revenue won: ${months.map((one) => `${month(one.month)} ${shortMoney(one.value)}`).join(", ")}`;

  return (
    <div ref={ref} className="h-55" role="img" aria-label={label}>
      {width > 0 && (
        <ComposedChart
          width={width}
          height={220}
          data={data}
          margin={{ top: 12, right: 0, bottom: 0, left: 0 }}
          accessibilityLayer={false}
          role="presentation"
        >
          <YAxis hide domain={[0, Math.max(1, ...months.map((one) => one.value))]} />
          <XAxis
            dataKey="month"
            padding={{ left: step / 2, right: step / 2 }}
            height={46 + drop}
            interval={0}
            axisLine={false}
            tickLine={false}
            tick={({ x, y, index }) => (
              <g textAnchor="middle">
                <text x={x} y={Number(y) + 14} className="fill-quiet text-[12px]">
                  {month(months[index].month)}
                </text>
                <text
                  x={x}
                  y={Number(y) + 33 + (index % 2) * drop}
                  className="mono text-[12px] tracking-[-0.04em]"
                  fill="var(--color-ink)"
                >
                  {shortMoney(months[index].value)}
                </text>
              </g>
            )}
          />
          <Area
            {...still}
            dataKey="value"
            stroke="none"
            fill={WON}
            fillOpacity={0.07}
            activeDot={false}
          />
          <Line
            {...still}
            dataKey="past"
            stroke={WON}
            strokeWidth={2.5}
            dot={{ r: 5, fill: WON, stroke: "var(--color-panel)", strokeWidth: 2 }}
            activeDot={false}
          />
          <Line
            {...still}
            dataKey="now"
            stroke={WON}
            strokeWidth={2.5}
            strokeDasharray="2 6"
            strokeLinecap="round"
            activeDot={false}
            dot={({ cx, cy, index }) =>
              index === last ? (
                <circle
                  key={index}
                  cx={cx}
                  cy={cy}
                  r={5}
                  fill="var(--color-panel)"
                  stroke={WON}
                  strokeWidth={2}
                />
              ) : (
                <g key={index} />
              )
            }
          />
        </ComposedChart>
      )}
    </div>
  );
}
