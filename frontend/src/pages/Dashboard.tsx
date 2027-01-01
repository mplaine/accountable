import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/api";
import { Figure } from "@/components/Figure";
import { PageTitle, Panel } from "@/components/Page";
import { Empty, Loaded } from "@/components/States";
import { money } from "@/lib/format";
import { sentence } from "@/lib/messages";
import { FollowUps, Recent } from "./dashboard/Lists";
import { Funnel } from "./dashboard/Funnel";
import { RevenueLine } from "./dashboard/RevenueLine";
import { WonBars } from "./dashboard/WonBars";
import { OrganizationForm } from "./forms/OrganizationForm";

export function Dashboard() {
  const query = useQuery({ queryKey: ["dashboard"], queryFn: api.dashboard });
  const [adding, setAdding] = useState(false);

  return (
    <div className="pt-6.5">
      <Loaded query={query}>
        {({
          has_records,
          won_months,
          open_value,
          open_count,
          expected_revenue,
          funnel,
          follow_ups,
          recent,
        }) => {
          if (!has_records)
            return (
              <div className="grid gap-4">
                <PageTitle>Dashboard</PageTitle>
                <Empty
                  first="No records yet."
                  then="Add an organization first, then a contact and a deal."
                  button="Add organization"
                  onAdd={() => setAdding(true)}
                />
              </div>
            );
          const [before, now] = won_months.slice(-2);
          return (
            <>
              <div className="flex items-center justify-between gap-8 pb-6">
                <h1 className="max-w-[11em] font-serif text-[32px] leading-[1.1] font-normal min-[1400px]:text-[38px]">
                  {sentence(follow_ups.overdue.length, follow_ups.today.length)}
                </h1>
                <dl className="flex gap-6 min-[1400px]:gap-9">
                  <Figure
                    label="Revenue won this month"
                    note={
                      <>
                        Last month <span className="mono">{money(before.value)}</span>
                      </>
                    }
                  >
                    {money(now.value)}
                  </Figure>
                  <Figure
                    label="Deals won this month"
                    note={
                      <>
                        Last month <span className="mono">{before.count}</span>
                      </>
                    }
                  >
                    {now.count}
                  </Figure>
                  <Figure
                    label="Open pipeline"
                    note={
                      <>
                        <span className="mono">{open_count}</span> open{" "}
                        {open_count === 1 ? "deal" : "deals"}
                      </>
                    }
                  >
                    {money(open_value)}
                  </Figure>
                  <Figure label="Expected revenue" note="Value times probability">
                    {money(expected_revenue)}
                  </Figure>
                </dl>
              </div>
              <div className="grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-4">
                <div className="col-span-2">
                  <Panel
                    title="Sales funnel"
                    action={
                      <p className="text-[13px] text-quiet">
                        Value that reaches each stage, and its share of the stage before
                      </p>
                    }
                  >
                    <Funnel steps={funnel} />
                  </Panel>
                </div>
                <Panel title="Revenue won each month">
                  <RevenueLine months={won_months} />
                </Panel>
                <Panel title="Deals won each month">
                  <WonBars months={won_months} />
                </Panel>
                <Panel title="Recent activity">
                  <Recent entries={recent} />
                </Panel>
                <Panel title="Follow-ups">
                  <FollowUps groups={follow_ups} />
                </Panel>
              </div>
            </>
          );
        }}
      </Loaded>
      {adding && <OrganizationForm onClose={() => setAdding(false)} />}
    </div>
  );
}
