import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { api } from "@/api";
import { StatusBadge } from "@/components/Badges";
import { DealList } from "@/components/DealList";
import { DeleteDialog } from "@/components/DeleteDialog";
import { Details, Panel, RecordHeader } from "@/components/Page";
import { Loaded } from "@/components/States";
import { WebsiteLink } from "@/components/WebsiteLink";
import { deleteOrganization } from "@/lib/messages";
import { OrganizationForm } from "./forms/OrganizationForm";

export function Organization({ id }: { id: number }) {
  const navigate = useNavigate();
  const query = useQuery({ queryKey: ["organizations", id], queryFn: () => api.organization(id) });
  const contacts = useQuery({ queryKey: ["contacts"], queryFn: api.contacts });
  const deals = useQuery({ queryKey: ["deals"], queryFn: api.deals });
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const close = () => setDialog(null);

  return (
    <Loaded query={query} list="organizations">
      {(organization) => (
        <>
          <RecordHeader
            list="Organizations"
            name={organization.name}
            onEdit={() => setDialog("edit")}
            onDelete={() => setDialog("delete")}
          />
          <div className="grid grid-cols-[minmax(0,4fr)_minmax(0,8fr)] items-start gap-4">
            <Panel title="Details">
              <Details
                items={[
                  [
                    "Website",
                    organization.website && <WebsiteLink address={organization.website} />,
                  ],
                  ["Industry", organization.industry],
                  ["Notes", organization.notes],
                ]}
              />
            </Panel>
            <div className="grid min-w-0 gap-4">
              <Panel title="Contacts">
                <Loaded query={contacts}>
                  {(all) => {
                    const theirs = all.filter((contact) => contact.organization_id === id);
                    if (theirs.length === 0)
                      return <p className="text-quiet">No contacts at this organization.</p>;
                    return (
                      <ul className="grid gap-3">
                        {theirs.map((contact) => (
                          <li
                            key={contact.id}
                            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4"
                          >
                            <div className="min-w-0">
                              <Link
                                to={`/contacts/${contact.id}`}
                                className="line-clamp-2 font-semibold wrap-anywhere hover:underline"
                              >
                                {contact.name}
                              </Link>
                              <p className="line-clamp-2 text-[13px] wrap-anywhere text-quiet">
                                {contact.job_title}
                              </p>
                            </div>
                            <StatusBadge status={contact.status} />
                          </li>
                        ))}
                      </ul>
                    );
                  }}
                </Loaded>
              </Panel>
              <Panel title="Deals">
                <Loaded query={deals}>
                  {(all) => (
                    <DealList
                      deals={all.filter((deal) => deal.organization_id === id)}
                      none="No deals with this organization."
                    />
                  )}
                </Loaded>
              </Panel>
            </div>
          </div>
          {dialog === "edit" && <OrganizationForm record={organization} onClose={close} />}
          {dialog === "delete" && (
            <DeleteDialog
              kind="organizations"
              id={id}
              ask={async () => deleteOrganization(await api.organization(id))}
              onClose={close}
              onDeleted={() => navigate("/organizations")}
            />
          )}
        </>
      )}
    </Loaded>
  );
}
