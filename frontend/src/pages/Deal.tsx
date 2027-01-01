import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { api } from "@/api";
import { Late, StageBadge } from "@/components/Badges";
import { DeleteDialog } from "@/components/DeleteDialog";
import { Details, Panel, RecordHeader } from "@/components/Page";
import { Loaded } from "@/components/States";
import { Timeline } from "@/components/Timeline";
import { closeDate, figures, isClosed, isLate } from "@/lib/deals";
import { day, money, today } from "@/lib/format";
import { deleteDeal } from "@/lib/messages";
import { DealForm } from "./forms/DealForm";

export function Deal({ id }: { id: number }) {
  const navigate = useNavigate();
  const query = useQuery({ queryKey: ["deals", id], queryFn: () => api.deal(id) });
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const close = () => setDialog(null);

  return (
    <Loaded query={query} list="deals">
      {(deal) => {
        const date = closeDate(deal);
        const late = isLate(deal, today());
        const link = (kind: string, number: number | null, name: string | null, none: string) =>
          number ? (
            <Link to={`/${kind}/${number}`} className="link">
              {name}
            </Link>
          ) : (
            none
          );
        return (
          <>
            <RecordHeader
              list="Deals"
              name={deal.name}
              badges={
                <>
                  <StageBadge stage={deal.stage} />
                  {late && <Late />}
                </>
              }
              onEdit={() => setDialog("edit")}
              onDelete={() => setDialog("delete")}
            />
            <div className="grid grid-cols-[minmax(0,4fr)_minmax(0,8fr)] items-start gap-4">
              <Panel title="Details">
                <Details
                  items={[
                    [
                      "Value",
                      <span className="mono text-2xl font-medium">{money(deal.value)}</span>,
                    ],
                    ["Probability of close", <span className="mono">{deal.probability}%</span>],
                    [
                      "Expected revenue",
                      <span className="mono">{money(figures([deal]).expected)}</span>,
                    ],
                    [
                      isClosed(deal.stage) ? "Closed" : "Expected close",
                      date && (
                        <span className={late ? "mono font-semibold text-raspberry" : "mono"}>
                          {day(date)}
                        </span>
                      ),
                    ],
                    [
                      "Organization",
                      link(
                        "organizations",
                        deal.organization_id,
                        deal.organization_name,
                        "No organization",
                      ),
                    ],
                    [
                      "Main contact",
                      link("contacts", deal.contact_id, deal.contact_name, "No main contact"),
                    ],
                  ]}
                />
              </Panel>
              <Timeline kind="deals" id={id} />
            </div>
            {dialog === "edit" && <DealForm record={deal} onClose={close} />}
            {dialog === "delete" && (
              <DeleteDialog
                kind="deals"
                id={id}
                ask={async () => deleteDeal(await api.deal(id))}
                onClose={close}
                onDeleted={() => navigate("/deals")}
              />
            )}
          </>
        );
      }}
    </Loaded>
  );
}
