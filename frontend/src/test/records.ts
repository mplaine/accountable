import type { Activity, Contact, DashboardData, Deal, Organization, StageChange } from "@/api";

/** Records for the tests. Each function fills in the fields that a test does not name. */

export const organization = (fields: Partial<Organization> = {}): Organization => ({
  id: 1,
  name: "Northside Bakery",
  website: "https://northside.example.com",
  industry: "Food and drink",
  notes: null,
  contact_count: 0,
  deal_count: 0,
  ...fields,
});

export const contact = (fields: Partial<Contact> = {}): Contact => ({
  id: 1,
  name: "Priya Shah",
  email: "priya@example.com",
  phone: "(303) 555-0100",
  job_title: "Office manager",
  organization_id: null,
  organization_name: null,
  status: "Lead",
  ...fields,
});

export const deal = (fields: Partial<Deal> = {}): Deal => ({
  id: 1,
  name: "Website rebuild",
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage: "New",
  value: 12500,
  probability: 5,
  expected_close_date: null,
  closed_date: null,
  position: 0,
  ...fields,
});

const owner = {
  deal_id: null,
  deal_name: null,
  contact_id: null,
  contact_name: null,
  organization_name: null,
};

export const activity = (fields: Partial<Activity> = {}): Activity => ({
  ...owner,
  kind: "activity",
  id: 1,
  at: "2027-01-05T18:00:00Z",
  type: "Call",
  description: "Agreed the price",
  follow_up_date: null,
  done: false,
  ...fields,
});

export const stageChange = (fields: Partial<StageChange> = {}): StageChange => ({
  ...owner,
  kind: "stage_change",
  id: 1,
  at: "2027-01-06T18:00:00Z",
  from_stage: "Proposal",
  to_stage: "Negotiation",
  ...fields,
});

const MONTHS = ["02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];

export const dashboard = (fields: Partial<DashboardData> = {}): DashboardData => ({
  today: "2027-01-14",
  has_records: true,
  won_months: [...MONTHS.map((month) => `2026-${month}`), "2027-01"].map((month) => ({
    month,
    value: 0,
    count: 0,
  })),
  open_value: 0,
  open_count: 0,
  expected_revenue: 0,
  funnel: (["New", "Qualified", "Proposal", "Negotiation", "Won"] as const).map((stage) => ({
    stage,
    value: 0,
    share: null,
  })),
  follow_ups: { overdue: [], today: [], upcoming: [] },
  recent: [],
  ...fields,
});
