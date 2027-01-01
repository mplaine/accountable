import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { api, type Activity } from "@/api";
import { ActivityForm } from "@/components/ActivityForm";
import { DeleteDialog } from "@/components/DeleteDialog";
import { DoneBox, EntryIcon, entryText } from "@/components/Entry";
import { Panel } from "@/components/Page";
import { Loaded } from "@/components/States";
import { Button } from "@/components/ui/button";
import { clock, day, today } from "@/lib/format";
import { deleteActivity } from "@/lib/messages";

type Props = { kind: "contacts" | "deals"; id: number };

/** The timeline of a contact or a deal, with the newest entry first. */
export function Timeline({ kind, id }: Props) {
  const query = useQuery({
    queryKey: [kind, id, "timeline"],
    queryFn: () => api.timeline(kind, id),
  });
  const [form, setForm] = useState<Activity | "new" | null>(null);
  const [leaving, setLeaving] = useState<Activity | null>(null);
  const log = (
    <Button size="sm" onClick={() => setForm("new")}>
      <Plus aria-hidden /> Log activity
    </Button>
  );

  return (
    <Panel title="Timeline" action={query.data && query.data.length > 0 && log}>
      <Loaded query={query}>
        {(entries) =>
          entries.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <p className="font-serif text-2xl">Nothing logged yet.</p>
              <p className="mb-2 text-quiet">Add a note, a call or an email.</p>
              {log}
            </div>
          ) : (
            <ul>
              {entries.map((entry) => (
                <li
                  key={`${entry.kind}-${entry.id}`}
                  className="grid grid-cols-[34px_minmax(0,1fr)_auto] gap-3 py-3"
                >
                  <EntryIcon entry={entry} />
                  <div className="min-w-0 pt-1">
                    <p className="font-medium wrap-anywhere whitespace-pre-line">
                      {entryText(entry)}
                    </p>
                    <p className="text-[13px] text-quiet">
                      <time dateTime={entry.at} className="mono">
                        {clock(entry.at)}
                      </time>
                      {/* On the page of a contact, each entry from a deal names the deal. */}
                      {kind === "contacts" && entry.deal_id && (
                        <>
                          {" "}
                          <Link
                            to={`/deals/${entry.deal_id}`}
                            className="link ml-1.5 wrap-anywhere underline"
                          >
                            {entry.deal_name}
                          </Link>
                        </>
                      )}
                    </p>
                    {entry.kind === "activity" && entry.follow_up_date && (
                      <FollowUp activity={entry} date={entry.follow_up_date} />
                    )}
                  </div>
                  {entry.kind === "activity" && (
                    <div className="flex">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${entry.type.toLowerCase()}: ${entry.description}`}
                        onClick={() => setForm(entry)}
                      >
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${entry.type.toLowerCase()}: ${entry.description}`}
                        onClick={() => setLeaving(entry)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )
        }
      </Loaded>
      {form && (
        <ActivityForm
          record={form === "new" ? undefined : form}
          owner={kind === "contacts" ? { contact_id: id } : { deal_id: id }}
          onClose={() => setForm(null)}
        />
      )}
      {leaving && (
        <DeleteDialog
          kind="activities"
          id={leaving.id}
          ask={async () => deleteActivity(leaving.type)}
          onClose={() => setLeaving(null)}
        />
      )}
    </Panel>
  );
}

function FollowUp({ activity, date }: { activity: Activity; date: string }) {
  const overdue = !activity.done && date < today();
  return (
    <div className="mt-2 flex items-center gap-2.5">
      <DoneBox activity={activity} />
      <span className={overdue ? "font-semibold text-raspberry" : "text-quiet"}>
        Follow up <span className="mono ml-0.5">{day(date)}</span>
      </span>
      {overdue && <span className="font-semibold text-raspberry">Overdue</span>}
      {activity.done && <span className="text-quiet">Done</span>}
    </div>
  );
}
