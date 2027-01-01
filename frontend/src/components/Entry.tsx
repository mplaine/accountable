import { useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft, Check, Mail, Phone, StickyNote } from "lucide-react";
import { toast } from "sonner";
import { api, type Activity, type Entry } from "@/api";

const icons = { Note: StickyNote, Call: Phone, Email: Mail };

/** The round sign of an entry. Its name helps a person who cannot see it. */
export function EntryIcon({ entry }: { entry: Entry }) {
  const Icon = entry.kind === "activity" ? icons[entry.type] : ArrowRightLeft;
  return (
    <span className="grid size-8.5 shrink-0 place-items-center rounded-full bg-page">
      <Icon className="size-4.5" strokeWidth={1.75} aria-hidden />
      <span className="sr-only">{entry.kind === "activity" ? entry.type : "Stage"}</span>
    </span>
  );
}

export const entryText = (entry: Entry) =>
  entry.kind === "activity"
    ? entry.description
    : `Moved from ${entry.from_stage} to ${entry.to_stage}`;

/** The box that marks a follow-up done, and undoes that mark. */
export function DoneBox({ activity, onSaved }: { activity: Activity; onSaved?: () => void }) {
  const client = useQueryClient();

  async function change() {
    try {
      await api.change("activities", activity.id, { done: !activity.done });
    } catch (error) {
      toast.error((error as Error).message);
      return;
    }
    await client.invalidateQueries();
    onSaved?.();
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={activity.done}
      aria-label={`Done: ${activity.description}`}
      onClick={change}
      className="grid size-5.5 shrink-0 place-items-center rounded-[7px] inset-ring-[1.5px] inset-ring-quiet text-transparent hover:bg-sea-green hover:text-midnight aria-checked:inset-ring-sea-green aria-checked:bg-sea-green aria-checked:text-midnight"
    >
      <Check className="size-3.5" strokeWidth={3} aria-hidden />
    </button>
  );
}
