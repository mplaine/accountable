import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_equalsString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  type ColumnDef,
} from "@tanstack/react-table";
import type { ReactNode } from "react";

export const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

export type Column<Row> = {
  id: string;
  header: string;
  value: (row: Row) => string | number | null;
  /** The search covers the text columns. */
  text?: boolean;
  /** The values in an order of their own, such as the stages. */
  order?: readonly string[];
  cell?: (row: Row) => ReactNode;
  /** The width of the column. */
  width?: string;
  /** Show the values in the font for numbers. */
  mono?: boolean;
};

const words = new Intl.Collator("en", { sensitivity: "base", numeric: true });

const lower = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

/** The options that make the search cover the text columns only. */
export const searchOnly = {
  // Without this option, an empty value in the first row turns the search of that column off.
  getColumnCanGlobalFilter: () => true,
  // The type of the row names only what the search needs, so the options fit a table of any record.
  globalFilterFn: (row: { getValue: (id: string) => unknown }, id: string, search: unknown) =>
    lower(row.getValue(id)).includes(lower(search)),
};

export const toColumns = <Row extends object>(
  columns: Column<Row>[],
): ColumnDef<typeof features, Row>[] =>
  columns.map(({ id, header, value, text, order }) => ({
    id,
    header,
    // The library puts an undefined value last in both directions.
    accessorFn: (row) => value(row) ?? undefined,
    sortUndefined: "last",
    sortDescFirst: false,
    sortFn: (a, b) => {
      const [first, second] = [a.getValue(id), b.getValue(id)];
      if (order) return order.indexOf(String(first)) - order.indexOf(String(second));
      if (typeof first === "number" && typeof second === "number") return first - second;
      return words.compare(String(first), String(second));
    },
    filterFn: filterFn_equalsString,
    enableGlobalFilter: text === true,
  }));
