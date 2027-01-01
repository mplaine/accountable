import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { api } from "@/api";
import { StatusBadge } from "@/components/Badges";
import { DealList } from "@/components/DealList";
import { DeleteDialog } from "@/components/DeleteDialog";
import { Details, Panel, RecordHeader } from "@/components/Page";
import { Loaded } from "@/components/States";
import { Timeline } from "@/components/Timeline";
import { deleteContact } from "@/lib/messages";
import { ContactForm } from "./forms/ContactForm";

export function Contact({ id }: { id: number }) {
  const navigate = useNavigate();
  const query = useQuery({ queryKey: ["contacts", id], queryFn: () => api.contact(id) });
  const deals = useQuery({ queryKey: ["deals"], queryFn: api.deals });
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const close = () => setDialog(null);

  return (
    <Loaded query={query} list="contacts">
      {(contact) => (
        <>
          <RecordHeader
            list="Contacts"
            name={contact.name}
            badges={<StatusBadge status={contact.status} />}
            onEdit={() => setDialog("edit")}
            onDelete={() => setDialog("delete")}
          />
          <div className="grid grid-cols-[minmax(0,4fr)_minmax(0,8fr)] items-start gap-4">
            <div className="grid min-w-0 gap-4">
              <Panel title="Details">
                <Details
                  items={[
                    [
                      "Organization",
                      contact.organization_id ? (
                        <Link to={`/organizations/${contact.organization_id}`} className="link">
                          {contact.organization_name}
                        </Link>
                      ) : (
                        "No organization"
                      ),
                    ],
                    ["Job title", contact.job_title],
                    ["Email", contact.email],
                    ["Phone", contact.phone && <span className="mono">{contact.phone}</span>],
                  ]}
                />
              </Panel>
              <Panel title="Deals">
                <Loaded query={deals}>
                  {(all) => (
                    <DealList
                      deals={all.filter((deal) => deal.contact_id === id)}
                      none="Not the main contact of any deal."
                    />
                  )}
                </Loaded>
              </Panel>
            </div>
            <Timeline kind="contacts" id={id} />
          </div>
          {dialog === "edit" && <ContactForm record={contact} onClose={close} />}
          {dialog === "delete" && (
            <DeleteDialog
              kind="contacts"
              id={id}
              ask={async () => deleteContact(await api.contact(id))}
              onClose={close}
              onDeleted={() => navigate("/contacts")}
            />
          )}
        </>
      )}
    </Loaded>
  );
}
