import { useQuery } from "@tanstack/react-query";
import { api, type Organization } from "@/api";
import { RecordLink } from "@/components/RecordTable";
import { WebsiteLink } from "@/components/WebsiteLink";
import { deleteOrganization } from "@/lib/messages";
import type { Column } from "@/lib/table";
import { OrganizationForm } from "./forms/OrganizationForm";
import { ListPage } from "./ListPage";

const columns: Column<Organization>[] = [
  {
    id: "name",
    header: "Name",
    value: (row) => row.name,
    text: true,
    cell: (row) => <RecordLink to={`/organizations/${row.id}`}>{row.name}</RecordLink>,
  },
  {
    id: "industry",
    header: "Industry",
    value: (row) => row.industry,
    text: true,
    width: "w-[20%]",
  },
  {
    id: "website",
    header: "Website",
    value: (row) => row.website,
    text: true,
    width: "w-[30%]",
    cell: (row) => <WebsiteLink address={row.website} />,
  },
  {
    id: "contacts",
    header: "Contacts",
    value: (row) => row.contact_count,
    width: "w-28",
    mono: true,
  },
  { id: "deals", header: "Deals", value: (row) => row.deal_count, width: "w-24", mono: true },
];

const order = { id: "name", desc: false };

export function Organizations() {
  return (
    <ListPage
      title="Organizations"
      kind="organizations"
      noun={["organization", "organizations"]}
      query={useQuery({ queryKey: ["organizations"], queryFn: api.organizations })}
      columns={columns}
      order={order}
      empty={{
        first: "No organizations yet.",
        then: "Add the first company you do business with.",
      }}
      Form={OrganizationForm}
      ask={async (id) => deleteOrganization(await api.organization(id))}
    />
  );
}
