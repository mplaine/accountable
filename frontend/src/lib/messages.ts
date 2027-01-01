import type { ActivityType } from "@/api";

/** The question, and what happens to the linked records. */
export type DeleteMessage = { title: string; detail: string };

const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

const stay = (whose: string, counts: [number, string][], lost: string) => {
  const parts = counts.filter(([count]) => count > 0);
  if (parts.length === 0) return "";
  const verb = parts.length === 1 && parts[0][0] === 1 ? "stays" : "stay";
  return `${whose} ${parts.map(([count, noun]) => plural(count, noun)).join(" and ")} ${verb}, with no ${lost}.`;
};

type Activities = { activity_count: number; open_follow_up_count: number };

const activities = ({ activity_count, open_follow_up_count }: Activities) => {
  const all = plural(activity_count, "activity", "activities");
  if (open_follow_up_count === 0) return all;
  return activity_count === 1
    ? `${all}, with an open follow-up`
    : `${all}, ${open_follow_up_count} of them with an open follow-up`;
};

export const deleteOrganization = (record: {
  name: string;
  contact_count: number;
  deal_count: number;
}): DeleteMessage => ({
  title: `Delete ${record.name}?`,
  detail: stay(
    "Its",
    [
      [record.contact_count, "contact"],
      [record.deal_count, "deal"],
    ],
    "organization",
  ),
});

export const deleteContact = (
  record: { name: string; deal_count: number } & Activities,
): DeleteMessage => ({
  title: `Delete ${record.name}?`,
  detail: [
    record.activity_count > 0 && `This also deletes ${activities(record)}.`,
    stay("Their", [[record.deal_count, "deal"]], "main contact"),
  ]
    .filter(Boolean)
    .join(" "),
});

export function deleteDeal(record: { name: string } & Activities): DeleteMessage {
  const before =
    record.activity_count > 0
      ? `${activities(record)}${record.open_follow_up_count > 0 ? "," : ""} and `
      : "";
  return {
    title: `Delete ${record.name}?`,
    detail: `This also deletes ${before}its stage history.`,
  };
}

export const deleteActivity = (type: ActivityType): DeleteMessage => ({
  title: `Delete this ${type.toLowerCase()}?`,
  detail: "",
});

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const inWords = (count: number) => WORDS[count] ?? String(count);

/** The sentence at the top of the dashboard. It names only the groups that have follow-ups. */
export function sentence(overdue: number, today: number): string {
  if (overdue === 0 && today === 0) return "No follow-ups are overdue or due today.";
  const be = (count: number) => (count === 1 ? "is" : "are");
  const first = overdue || today;
  const start = `${inWords(first)} follow-up${first === 1 ? "" : "s"} ${be(first)} ${overdue ? "overdue" : "due today"}`;
  const end = overdue && today ? `, and ${inWords(today)} ${be(today)} due today` : "";
  return `${start[0].toUpperCase()}${start.slice(1)}${end}.`;
}
