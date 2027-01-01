import { Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

/** The heading of a table or of the pipeline. */
export const PageTitle = ({ children }: { children: string }) => (
  <h1 className="text-3xl leading-[1.1]">{children}</h1>
);

type HeaderProps = {
  list: string;
  name: string;
  badges?: ReactNode;
  onEdit: () => void;
  onDelete: () => void;
};

/** The heading of a record, with its two buttons. */
export function RecordHeader({ list, name, badges, onEdit, onDelete }: HeaderProps) {
  return (
    <header className="pt-1 pb-5">
      <Link to={`/${list.toLowerCase()}`} className="link text-[13px] font-medium">
        {list}
      </Link>
      <div className="mt-1 flex items-start justify-between gap-6">
        <div className="min-w-0">
          <h1 className="text-3xl leading-tight wrap-anywhere">{name}</h1>
          {badges && <div className="mt-2 flex gap-2">{badges}</div>}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" className="bg-white" onClick={onEdit}>
            <Pencil aria-hidden /> Edit
          </Button>
          <Button variant="secondary" className="bg-white" onClick={onDelete}>
            <Trash2 aria-hidden /> Delete
          </Button>
        </div>
      </div>
    </header>
  );
}

export function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="panel min-w-0">
      <div className="mb-4.5 flex items-baseline justify-between gap-4">
        <h2 className="text-[17px]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** The details of a record. A detail with no value says so. */
export function Details({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-3.5">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-[13px] text-quiet">{label}</dt>
          <dd className="wrap-anywhere whitespace-pre-line">
            {value || <span className="text-quiet">Not set</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
