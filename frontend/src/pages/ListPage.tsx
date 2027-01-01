import type { UseQueryResult } from "@tanstack/react-query";
import { useState, type ComponentType, type ReactNode } from "react";
import type { Kind } from "@/api";
import { DeleteDialog } from "@/components/DeleteDialog";
import { PageTitle } from "@/components/Page";
import { RecordTable } from "@/components/RecordTable";
import { Empty, Loaded } from "@/components/States";
import type { DeleteMessage } from "@/lib/messages";
import type { Column } from "@/lib/table";

type Props<Row> = {
  title: string;
  kind: Kind;
  noun: [string, string];
  query: UseQueryResult<Row[]>;
  columns: Column<Row>[];
  order: { id: string; desc: boolean };
  filter?: { id: string; value: string };
  /** What to say on the empty screen. */
  empty: { first: string; then: string };
  Form: ComponentType<{ record?: Row; onClose: () => void }>;
  ask: (id: number) => Promise<DeleteMessage>;
  children?: ReactNode;
};

/** A section that opens on a table, with its form and its delete dialog. */
export function ListPage<Row extends { id: number; name: string }>(props: Props<Row>) {
  const { title, kind, noun, query, columns, order, filter, empty, Form, ask, children } = props;
  const [form, setForm] = useState<Row | "new" | null>(null);
  const [leaving, setLeaving] = useState<Row | null>(null);

  return (
    <>
      <header className="pt-5 pb-5">
        <PageTitle>{title}</PageTitle>
      </header>
      <Loaded query={query}>
        {(rows) =>
          rows.length === 0 ? (
            <Empty {...empty} button={`Add ${noun[0]}`} onAdd={() => setForm("new")} />
          ) : (
            <RecordTable
              noun={noun}
              rows={rows}
              columns={columns}
              order={order}
              filter={filter}
              onAdd={() => setForm("new")}
              onEdit={setForm}
              onDelete={setLeaving}
            >
              {children}
            </RecordTable>
          )
        }
      </Loaded>
      {form && <Form record={form === "new" ? undefined : form} onClose={() => setForm(null)} />}
      {leaving && (
        <DeleteDialog
          kind={kind}
          id={leaving.id}
          ask={() => ask(leaving.id)}
          onClose={() => setLeaving(null)}
        />
      )}
    </>
  );
}
