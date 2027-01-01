import { Link } from "react-router";
import type { Deal } from "@/api";
import { Late, StageBadge } from "@/components/Badges";
import { isLate } from "@/lib/deals";
import { money, today } from "@/lib/format";

/** The deals on the page of an organization or a contact. */
export function DealList({ deals, none }: { deals: Deal[]; none: string }) {
  if (deals.length === 0) return <p className="text-quiet">{none}</p>;
  return (
    <ul className="grid gap-3">
      {deals.map((deal) => (
        <li key={deal.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <Link
            to={`/deals/${deal.id}`}
            className="line-clamp-2 min-w-0 font-semibold wrap-anywhere hover:underline"
          >
            {deal.name}
          </Link>
          <span className="flex items-center gap-2">
            {isLate(deal, today()) && <Late />}
            <StageBadge stage={deal.stage} />
            <span className="mono">{money(deal.value)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
