import { useRef, type ReactNode } from "react";
import { Link } from "react-router";
import type { Activity, DashboardData, Entry } from "@/api";
import { DoneBox, EntryIcon, entryText } from "@/components/Entry";
import { clock, day } from "@/lib/format";

/** The link to the deal or the contact of an entry, and its organization. */
function Owner({ entry }: { entry: Entry }) {
  const [to, name] = entry.deal_id
    ? [`/deals/${entry.deal_id}`, entry.deal_name]
    : [`/contacts/${entry.contact_id}`, entry.contact_name];
  return (
    <p className="line-clamp-2 wrap-anywhere">
      <small className="text-[13px] text-quiet">
        <Link to={to} className="link underline">
          {name}
        </Link>
        {entry.organization_name && `, ${entry.organization_name}`}
      </small>
    </p>
  );
}

const Text = ({ children }: { children: ReactNode }) => (
  <p className="line-clamp-2 font-medium wrap-anywhere">{children}</p>
);

export function Recent({ entries }: { entries: Entry[] }) {
  if (entries.length === 0) return <p className="text-quiet">Nothing logged yet.</p>;
  return (
    <ul>
      {entries.map((entry) => (
        <li
          key={`${entry.kind}-${entry.id}`}
          className="grid grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-3 py-[13px]"
        >
          <EntryIcon entry={entry} />
          <div>
            <Text>{entryText(entry)}</Text>
            <Owner entry={entry} />
          </div>
          <time dateTime={entry.at} className="mono text-[12.5px] tracking-[-0.02em] text-quiet">
            {clock(entry.at)}
          </time>
        </li>
      ))}
    </ul>
  );
}

export function FollowUps({ groups }: { groups: DashboardData["follow_ups"] }) {
  const all = useRef<HTMLDivElement>(null);

  /** A finished follow-up leaves the list, so the focus moves to the next one. */
  function leave(activity: Activity) {
    const order = [...groups.overdue, ...groups.today, ...groups.upcoming];
    const place = order.indexOf(activity);
    const next = order[place + 1] ?? order[place - 1];
    const box = next && all.current?.querySelector<HTMLElement>(`[data-id="${next.id}"] button`);
    (box || all.current)?.focus();
  }

  const list = (name: string, rows: Activity[]) =>
    rows.length > 0 && (
      <div className="mt-5">
        <h3 className={name === "Overdue" ? "mb-1 text-raspberry" : "mb-1"}>{name}</h3>
        <ul aria-label={name}>
          {rows.map((activity) => (
            <li
              key={activity.id}
              data-id={activity.id}
              className="grid grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-3 py-2"
            >
              <DoneBox activity={activity} onSaved={() => leave(activity)} />
              <div>
                <Text>{activity.description}</Text>
                <Owner entry={activity} />
              </div>
              <span
                className={`mono text-[12.5px] tracking-[-0.02em] ${name === "Overdue" ? "font-semibold text-raspberry" : "text-quiet"}`}
              >
                {day(activity.follow_up_date!)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <div ref={all} tabIndex={-1} className="outline-none">
      {list("Overdue", groups.overdue)}
      {list("Today", groups.today)}
      {list("Upcoming", groups.upcoming)}
      {groups.overdue.length + groups.today.length + groups.upcoming.length === 0 && (
        <p className="text-quiet">No open follow-ups.</p>
      )}
    </div>
  );
}
