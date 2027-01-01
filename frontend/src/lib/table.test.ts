import { useTable } from "@tanstack/react-table";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { features, searchOnly, toColumns, type Column } from "./table";

type Row = {
  id: number;
  name: string;
  status: string;
  organization: string | null;
  value: number | null;
};

const columns: Column<Row>[] = [
  { id: "name", header: "Name", value: (row) => row.name, text: true },
  {
    id: "status",
    header: "Status",
    value: (row) => row.status,
    text: true,
    order: ["Lead", "Qualified", "Customer"],
  },
  { id: "organization", header: "Organization", value: (row) => row.organization, text: true },
  { id: "value", header: "Value", value: (row) => row.value },
];

const rows: Row[] = [
  { id: 1, name: "Priya Shah", status: "Customer", organization: "Marlow & Finch Law", value: 300 },
  { id: 2, name: "jonah Reyes", status: "Lead", organization: null, value: null },
  { id: 3, name: "Mei Tanaka", status: "Qualified", organization: "Shah Estates", value: 20 },
  { id: 4, name: "Amara Cole", status: "Lead", organization: "Copper Kettle Cafes", value: 1000 },
];

type State = { search?: string; sort?: [string, "up" | "down"]; status?: string };

const definitions = toColumns(columns);

function Ids({ search = "", sort, status }: State) {
  const table = useTable({
    ...searchOnly,
    features,
    columns: definitions,
    data: rows,
    initialState: {
      globalFilter: search,
      columnFilters: status ? [{ id: "status", value: status }] : [],
      sorting: sort ? [{ id: sort[0], desc: sort[1] === "down" }] : [],
    },
  });
  return table
    .getRowModel()
    .rows.map((row) => row.original.id)
    .join(",");
}

const ids = (state: State) =>
  renderToStaticMarkup(createElement(Ids, state)).split(",").filter(Boolean).map(Number);

describe("the search", () => {
  it("ignores upper and lower case", () => {
    expect(ids({ search: "JONAH" })).toEqual([2]);
    expect(ids({ search: "copper kettle" })).toEqual([4]);
  });

  it("ignores the spaces around the text", () => {
    expect(ids({ search: "  priya " })).toEqual([1]);
  });

  it("covers every text column, and no other column", () => {
    expect(ids({ search: "shah" })).toEqual([1, 3]);
    expect(ids({ search: "customer" })).toEqual([1]);
    expect(ids({ search: "1000" })).toEqual([]);
  });

  it("works with the status filter", () => {
    expect(ids({ status: "Lead" })).toEqual([2, 4]);
    expect(ids({ status: "Lead", search: "amara" })).toEqual([4]);
    expect(ids({ status: "Customer", search: "amara" })).toEqual([]);
  });
});

describe("the order", () => {
  it("of text ignores upper and lower case", () => {
    expect(ids({ sort: ["name", "up"] })).toEqual([4, 2, 3, 1]);
    expect(ids({ sort: ["name", "down"] })).toEqual([1, 3, 2, 4]);
  });

  it("of statuses is their own", () => {
    expect(ids({ sort: ["status", "up"] })).toEqual([2, 4, 3, 1]);
    expect(ids({ sort: ["status", "down"] })).toEqual([1, 3, 2, 4]);
  });

  it("puts empty values last in both directions", () => {
    expect(ids({ sort: ["organization", "up"] })).toEqual([4, 1, 3, 2]);
    expect(ids({ sort: ["organization", "down"] })).toEqual([3, 1, 4, 2]);
    expect(ids({ sort: ["value", "up"] })).toEqual([3, 1, 4, 2]);
    expect(ids({ sort: ["value", "down"] })).toEqual([4, 1, 3, 2]);
  });
});
