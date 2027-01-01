export type Stage = "New" | "Qualified" | "Proposal" | "Negotiation" | "Won" | "Lost";
export type Status = "Lead" | "Qualified" | "Customer";
export type ActivityType = "Note" | "Call" | "Email";

export type Organization = {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count: number;
  deal_count: number;
};

export type Contact = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: Status;
};

export type Deal = {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  stage: Stage;
  value: number;
  probability: number;
  expected_close_date: string | null;
  closed_date: string | null;
  position: number;
};

/** The counts that the delete message of one record needs. */
export type Counts = { deal_count: number; activity_count: number; open_follow_up_count: number };

/** `new_customer` is the name of the contact who has just become a customer. */
export type SavedDeal = { deal: Deal; new_customer: string | null };

type Owner = {
  deal_id: number | null;
  deal_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  organization_name: string | null;
};

export type Activity = Owner & {
  kind: "activity";
  id: number;
  at: string;
  type: ActivityType;
  description: string;
  follow_up_date: string | null;
  done: boolean;
};

export type StageChange = Owner & {
  kind: "stage_change";
  id: number;
  at: string;
  from_stage: Stage;
  to_stage: Stage;
};

export type Entry = Activity | StageChange;

export type DashboardData = {
  today: string;
  has_records: boolean;
  won_months: { month: string; value: number; count: number }[];
  open_value: number;
  open_count: number;
  expected_revenue: number;
  funnel: { stage: Stage; value: number; share: number | null }[];
  follow_ups: { overdue: Activity[]; today: Activity[]; upcoming: Activity[] };
  recent: Entry[];
};

export type Kind = "organizations" | "contacts" | "deals" | "activities";

/** An answer that is not a success. `fields` has a message for each wrong field. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export const NO_ANSWER = "Accountable does not answer. Check that it is running, then try again.";

async function request<T>(method: string, path: string, body?: object): Promise<T> {
  let answer: Response;
  let content: { message?: string; fields?: Record<string, string> } | undefined;
  try {
    answer = await fetch(`/api${path}`, {
      method,
      headers: body && { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
    // An answer that is not JSON comes from Vite, when the backend does not run.
    content = answer.status === 204 ? undefined : await answer.json();
  } catch {
    throw new ApiError(0, NO_ANSWER);
  }
  if (!answer.ok) throw new ApiError(answer.status, content?.message ?? NO_ANSWER, content?.fields);
  return content as T;
}

export const api = {
  organizations: () => request<Organization[]>("GET", "/organizations"),
  organization: (id: number) => request<Organization>("GET", `/organizations/${id}`),
  contacts: () => request<Contact[]>("GET", "/contacts"),
  contact: (id: number) => request<Contact & Counts>("GET", `/contacts/${id}`),
  deals: () => request<Deal[]>("GET", "/deals"),
  deal: (id: number) => request<Deal & Omit<Counts, "deal_count">>("GET", `/deals/${id}`),
  timeline: (kind: "contacts" | "deals", id: number) =>
    request<Entry[]>("GET", `/${kind}/${id}/timeline`),
  dashboard: () => request<DashboardData>("GET", "/dashboard"),
  add: <T>(kind: Kind, fields: object) => request<T>("POST", `/${kind}`, fields),
  change: <T>(kind: Kind, id: number, fields: object) =>
    request<T>("PATCH", `/${kind}/${id}`, fields),
  remove: (kind: Kind, id: number) => request<void>("DELETE", `/${kind}/${id}`),
  move: (id: number, stage: Stage, above: number | null) =>
    request<SavedDeal>("POST", `/deals/${id}/move`, { stage, above }),
};
