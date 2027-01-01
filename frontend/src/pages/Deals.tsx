import { useQuery } from "@tanstack/react-query";
import { api, type Deal } from "@/api";
import { Late, StageBadge } from "@/components/Badges";
import { OtherLink, RecordLink } from "@/components/RecordTable";
import { closeDate, isLate, STAGES } from "@/lib/deals";
import { day, money, today } from "@/lib/format";
import { deleteDeal } from "@/lib/messages";
import type { Column } from "@/lib/table";
import { DealForm } from "./forms/DealForm";
import { ListPage } from "./ListPage";

function CloseDate({ deal }: { deal: Deal }) {
  const date = closeDate(deal);
  const late = isLate(deal, today());
  return (
    <span className="flex flex-wrap items-center gap-x-2">
      <span className={late ? "mono font-semibold text-raspberry" : "mono"}>
        {date && day(date)}
      </span>
      {late && <Late />}
    </span>
  );
}

const columns: Column<Deal>[] = [
  {
    id: "name",
    header: "Name",
    value: (row) => row.name,
    text: true,
    cell: (row) => <RecordLink to={`/deals/${row.id}`}>{row.name}</RecordLink>,
  },
  {
    id: "organization",
    header: "Organization",
    value: (row) => row.organization_name,
    text: true,
    width: "w-[15%]",
    cell: (row) => (
      <OtherLink to={`/organizations/${row.organization_id}`}>{row.organization_name}</OtherLink>
    ),
  },
  {
    id: "contact",
    header: "Main contact",
    value: (row) => row.contact_name,
    text: true,
    width: "w-[13%]",
    cell: (row) => <OtherLink to={`/contacts/${row.contact_id}`}>{row.contact_name}</OtherLink>,
  },
  {
    id: "stage",
    header: "Stage",
    value: (row) => row.stage,
    text: true,
    order: STAGES.map((stage) => stage.name),
    width: "w-29",
    cell: (row) => <StageBadge stage={row.stage} />,
  },
  {
    id: "value",
    header: "Value",
    value: (row) => row.value,
    width: "w-31",
    mono: true,
    cell: (row) => money(row.value),
  },
  {
    id: "probability",
    header: "Probability",
    value: (row) => row.probability,
    width: "w-25",
    mono: true,
    cell: (row) => `${row.probability}%`,
  },
  {
    id: "close_date",
    header: "Close date",
    value: closeDate,
    width: "w-41",
    cell: (row) => <CloseDate deal={row} />,
  },
];

const order = { id: "close_date", desc: true };

export function Deals() {
  return (
    <ListPage
      title="Deals"
      kind="deals"
      noun={["deal", "deals"]}
      query={useQuery({ queryKey: ["deals"], queryFn: api.deals })}
      columns={columns}
      order={order}
      empty={{ first: "No deals yet.", then: "Add your first potential sale." }}
      Form={DealForm}
      ask={async (id) => deleteDeal(await api.deal(id))}
    />
  );
}
