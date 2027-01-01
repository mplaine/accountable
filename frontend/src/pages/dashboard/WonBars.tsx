import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import type { DashboardData } from "@/api";
import { month } from "@/lib/format";
import { useWidth } from "@/lib/useWidth";

/** The number of deals won in each month. */
export function WonBars({ months }: { months: DashboardData["won_months"] }) {
  const [ref, width] = useWidth();
  const label = `Deals won: ${months.map((one) => `${month(one.month)} ${one.count}`).join(", ")}`;

  return (
    <div ref={ref} className="h-55" role="img" aria-label={label}>
      {width > 0 && (
        <BarChart
          width={width}
          height={220}
          data={months}
          margin={{ top: 24, right: 0, bottom: 0, left: 0 }}
          accessibilityLayer={false}
          role="presentation"
        >
          <YAxis hide domain={[0, Math.max(1, ...months.map((one) => one.count))]} />
          <XAxis
            dataKey="month"
            height={30}
            interval={0}
            axisLine={false}
            tickLine={false}
            tick={({ x, y, index }) => (
              <text x={x} y={Number(y) + 14} textAnchor="middle" className="fill-quiet text-[12px]">
                {month(months[index].month)}
              </text>
            )}
          />
          {/* Recharts writes no label for a bar with no height, so a zero gets a height that nobody can see. */}
          <Bar
            dataKey="count"
            fill="var(--color-midnight)"
            radius={[5, 5, 0, 0]}
            barSize={Math.min(22, width / 12 - 8)}
            minPointSize={0.01}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="count"
              position="top"
              offset={8}
              className="mono text-[13px]"
              fill="var(--color-midnight)"
            />
          </Bar>
        </BarChart>
      )}
    </div>
  );
}
