import { cn } from "cn";
import type { Stage, Status } from "@/api";
import { stageOf } from "@/lib/deals";

const badge = "inline-block rounded-full px-2.5 text-xs leading-5 font-semibold whitespace-nowrap";

/** Each badge shows its word, so the color is never the only sign. */
export const Late = ({ className }: { className?: string }) => (
  <span className={cn(badge, "bg-raspberry px-2 text-white", className)}>Late</span>
);

export function StageBadge({ stage }: { stage: Stage }) {
  const { color, ink } = stageOf(stage);
  return (
    <span className={badge} style={{ background: color, color: ink }}>
      {stage}
    </span>
  );
}

export const STATUSES: readonly Status[] = ["Lead", "Qualified", "Customer"];

const fills = { Lead: "bg-sea-green", Qualified: "bg-marigold", Customer: "bg-coral" };

export const StatusBadge = ({ status }: { status: Status }) => (
  <span className={`${badge} ${fills[status]} text-midnight`}>{status}</span>
);
