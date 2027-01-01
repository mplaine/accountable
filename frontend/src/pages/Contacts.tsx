import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, type Contact, type Status } from "@/api";
import { STATUSES, StatusBadge } from "@/components/Badges";
import { OtherLink, RecordLink } from "@/components/RecordTable";
import { deleteContact } from "@/lib/messages";
import type { Column } from "@/lib/table";
import { ContactForm } from "./forms/ContactForm";
import { ListPage } from "./ListPage";

const columns: Column<Contact>[] = [
  {
    id: "name",
    header: "Name",
    value: (row) => row.name,
    text: true,
    cell: (row) => <RecordLink to={`/contacts/${row.id}`}>{row.name}</RecordLink>,
  },
  {
    id: "status",
    header: "Status",
    value: (row) => row.status,
    text: true,
    order: STATUSES,
    width: "w-28",
    cell: (row) => <StatusBadge status={row.status} />,
  },
  {
    id: "organization",
    header: "Organization",
    value: (row) => row.organization_name,
    text: true,
    cell: (row) => (
      <OtherLink to={`/organizations/${row.organization_id}`}>{row.organization_name}</OtherLink>
    ),
  },
  { id: "job_title", header: "Job title", value: (row) => row.job_title, text: true },
  { id: "email", header: "Email", value: (row) => row.email, text: true, width: "w-[22%]" },
  {
    id: "phone",
    header: "Phone",
    value: (row) => row.phone,
    text: true,
    width: "w-36",
    mono: true,
  },
];

const order = { id: "name", desc: false };

export function Contacts() {
  const query = useQuery({ queryKey: ["contacts"], queryFn: api.contacts });
  const [status, setStatus] = useState<Status | null>(null);
  const count = (wanted: Status | null) =>
    query.data?.filter((contact) => !wanted || contact.status === wanted).length;
  return (
    <ListPage
      title="Contacts"
      kind="contacts"
      noun={["contact", "contacts"]}
      query={query}
      columns={columns}
      order={order}
      filter={status ? { id: "status", value: status } : undefined}
      empty={{ first: "No contacts yet.", then: "Add the first person you deal with." }}
      Form={ContactForm}
      ask={async (id) => deleteContact(await api.contact(id))}
    >
      <div role="group" aria-label="Status" className="flex gap-1 rounded-[10px] bg-lane p-1">
        {[null, ...STATUSES].map((one) => (
          <button
            key={one}
            type="button"
            aria-pressed={status === one}
            onClick={() => setStatus(one)}
            className="rounded-md px-3 py-1 font-medium text-midnight aria-pressed:bg-white aria-pressed:font-semibold"
          >
            {one ?? "All"} <span className="mono text-[13px] font-normal">{count(one)}</span>
          </button>
        ))}
      </div>
    </ListPage>
  );
}
