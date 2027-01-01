import { useTable, type PaginationState, type SortingState } from "@tanstack/react-table";
import { cn } from "cn";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { features, searchOnly, toColumns, type Column } from "@/lib/table";

const PAGE = 50;

type Props<Row> = {
  /** One record and several records, such as "deal" and "deals". */
  noun: [string, string];
  rows: Row[];
  columns: Column<Row>[];
  /** The first order of the table. */
  order: { id: string; desc: boolean };
  /** Show only the rows with this value in this column. */
  filter?: { id: string; value: string };
  onAdd: () => void;
  onEdit: (row: Row) => void;
  onDelete: (row: Row) => void;
  /** The controls beside the search. */
  children?: ReactNode;
};

/** A table with a search, sorting and pages. `columns` must stay the same between renders. */
export function RecordTable<Row extends { id: number; name: string }>(props: Props<Row>) {
  const { noun, rows, columns, order, filter, onAdd, onEdit, onDelete, children } = props;
  const [search, setSearch] = useState("");
  const searchBox = useRef<HTMLInputElement>(null);
  const [sorting, setSorting] = useState<SortingState>([order]);
  const [page, setPage] = useState<PaginationState>({ pageIndex: 0, pageSize: PAGE });
  const definitions = useMemo(() => toColumns(columns), [columns]);

  // A new search, filter or order starts again on the first page. A saved change does not.
  const question = JSON.stringify([search, filter, sorting]);
  const [asked, setAsked] = useState(question);
  if (asked !== question) {
    setAsked(question);
    setPage({ pageIndex: 0, pageSize: PAGE });
  }

  const table = useTable({
    ...searchOnly,
    features,
    columns: definitions,
    data: rows,
    getRowId: (row) => String(row.id),
    state: {
      globalFilter: search,
      columnFilters: filter ? [filter] : [],
      sorting,
      pagination: page,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPage,
    enableSortingRemoval: false,
    enableMultiSort: false,
    autoResetPageIndex: false,
  });

  const total = table.getFilteredRowModel().rows.length;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  // The last row of a page can go away.
  if (page.pageIndex >= pages) setPage({ pageIndex: pages - 1, pageSize: PAGE });
  const [one, many] = noun;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-72">
          <Search
            className="pointer-events-none absolute top-2.5 left-3 size-4 text-quiet"
            aria-hidden
          />
          <Input
            ref={searchBox}
            type="search"
            aria-label={`Search ${many}`}
            placeholder={`Search ${many}`}
            className="pl-9"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {children}
        <Button className="ml-auto" onClick={onAdd}>
          <Plus aria-hidden /> Add {one}
        </Button>
      </div>

      <div className="panel px-0 pt-2 pb-3">
        <table className="w-full table-fixed border-separate border-spacing-0">
          <thead>
            <tr>
              {table.getHeaderGroups()[0].headers.map((header, index) => {
                const sorted = header.column.getIsSorted();
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined}
                    className={cn("px-3 py-2 text-left first:pl-6", columns[index].width)}
                  >
                    <button
                      type="button"
                      onClick={() => header.column.toggleSorting()}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-quiet hover:text-midnight"
                    >
                      {columns[index].header}
                      {sorted === "asc" && <ArrowUp className="size-3.5" aria-hidden />}
                      {sorted === "desc" && <ArrowDown className="size-3.5" aria-hidden />}
                    </button>
                  </th>
                );
              })}
              <th className="w-24">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="group hover:bg-page/60">
                {row.getAllCells().map((cell, index) => {
                  const column = columns[index];
                  return (
                    <td
                      key={cell.id}
                      className={cn(
                        "px-3 py-2.5 align-middle wrap-anywhere first:pl-6",
                        column.mono && "mono",
                      )}
                    >
                      {column.cell ? (
                        column.cell(row.original)
                      ) : (
                        <span className="line-clamp-2">{column.value(row.original)}</span>
                      )}
                    </td>
                  );
                })}
                <td className="pr-4 text-right whitespace-nowrap">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${row.original.name}`}
                    onClick={() => onEdit(row.original)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${row.original.name}`}
                    onClick={() => onDelete(row.original)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {total === 0 && (
          <div className="flex flex-col items-center gap-3 py-12">
            <p className="max-w-full px-6 wrap-anywhere">
              No {many} match{search.trim() ? ` "${search.trim()}"` : ""}.
            </p>
            {search && (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch("");
                  searchBox.current?.focus();
                }}
              >
                Clear search
              </Button>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-4 px-6 pt-3 text-[13px] text-quiet">
          <span role="status">
            <span className="mono">{total.toLocaleString("en-US")}</span> {total === 1 ? one : many}
          </span>
          {pages > 1 && (
            <div className="flex items-center gap-2">
              {/* A disabled button loses the focus. These two buttons only look disabled, so they keep it. */}
              <PageButton
                label="Previous page"
                off={page.pageIndex === 0}
                onClick={() => table.previousPage()}
              >
                <ChevronLeft aria-hidden />
              </PageButton>
              <span>
                Page <span className="mono">{page.pageIndex + 1}</span> of{" "}
                <span className="mono">{pages}</span>
              </span>
              <PageButton
                label="Next page"
                off={page.pageIndex === pages - 1}
                onClick={() => table.nextPage()}
              >
                <ChevronRight aria-hidden />
              </PageButton>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function PageButton({
  label,
  off,
  onClick,
  children,
}: {
  label: string;
  off: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-disabled={off}
      className="aria-disabled:opacity-40"
      onClick={() => off || onClick()}
    >
      {children}
    </Button>
  );
}

/** The name in a row opens the record. */
export const RecordLink = ({ to, children }: { to: string; children: string }) => (
  <Link to={to} className="line-clamp-2 font-semibold hover:underline">
    {children}
  </Link>
);

/** A link to another record, or nothing. */
export const OtherLink = ({ to, children }: { to: string; children: string | null }) =>
  children && (
    <Link to={to} className="link line-clamp-2">
      {children}
    </Link>
  );
