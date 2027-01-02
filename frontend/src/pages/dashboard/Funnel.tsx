import type { DashboardData } from "@/api";
import { stageOf } from "@/lib/deals";
import { money } from "@/lib/format";
import { CORNER, funnelSteps, ROW } from "@/lib/funnel";
import { useWidth } from "@/lib/useWidth";

/** The value that reaches each stage. The shape is our own, because no chart library draws it. */
export function Funnel({ steps }: { steps: DashboardData["funnel"] }) {
  const [ref, width] = useWidth();
  const share = (index: number) => {
    if (index === 0) return "All deals";
    return steps[index].share === null ? "" : `${steps[index].share}% of ${steps[index - 1].stage}`;
  };
  const label = steps
    .map(({ stage, value }, index) =>
      [`${stage} ${money(value)}`, share(index)].filter(Boolean).join(", "),
    )
    .join("; ");

  return (
    <div ref={ref} className="h-[197px]">
      {width > 0 && (
        <svg width={width} height={197} role="img" aria-label={label}>
          {funnelSteps(steps, width).map(({ path, inside, nameX, lineX }, index) => {
            const { stage, value } = steps[index];
            const { color, ink } = stageOf(stage);
            const middle = index * ROW + 18.5;
            const text = money(value);
            return (
              <g key={stage}>
                {path && (
                  <path
                    d={path}
                    fill={color}
                    stroke={color}
                    strokeWidth={2 * CORNER}
                    strokeLinejoin="round"
                  />
                )}
                <text
                  x={nameX}
                  y={middle + 5}
                  textAnchor={inside ? "middle" : "start"}
                  className="text-sm font-semibold"
                  fill={inside ? ink : "currentColor"}
                >
                  {stage}
                </text>
                <line
                  x1={lineX}
                  x2={width - 162 - text.length * 8.4}
                  y1={middle}
                  y2={middle}
                  stroke="var(--color-dots)"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeDasharray="0 5"
                />
                <text
                  x={width - 150}
                  y={middle + 5}
                  textAnchor="end"
                  className="mono text-sm font-medium"
                  fill="currentColor"
                >
                  {text}
                </text>
                <text x={width} y={middle + 5} textAnchor="end" className="fill-quiet text-[13px]">
                  {share(index)}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
