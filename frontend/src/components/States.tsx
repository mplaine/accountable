import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ApiError, NO_ANSWER } from "@/api";
import { Button } from "@/components/ui/button";

function Message({ first, children }: { first: string; children: ReactNode }) {
  return (
    <div className="panel flex flex-col items-center gap-3 px-6 py-16 text-center">
      <p className="font-serif text-3xl leading-tight">{first}</p>
      {children}
    </div>
  );
}

/** An empty screen says what to add first. */
export function Empty({
  first,
  then,
  button,
  onAdd,
}: {
  first: string;
  then: string;
  button: string;
  onAdd: () => void;
}) {
  return (
    <Message first={first}>
      <p className="text-quiet">{then}</p>
      <Button className="mt-2" onClick={onAdd}>
        {button}
      </Button>
    </Message>
  );
}

export function NotFound({ list }: { list: string }) {
  return (
    <Message first="This record no longer exists">
      <Link className="link font-medium" to={`/${list}`}>
        All {list}
      </Link>
    </Message>
  );
}

/** The button leaves the screen after a success, so the focus goes to the screen. */
function TryAgain({ retry, size }: { retry: () => void; size?: "sm" }) {
  return (
    <Button
      size={size}
      onClick={() => {
        document.querySelector("main")?.focus();
        retry();
      }}
    >
      Try again
    </Button>
  );
}

function NoAnswer({ message, retry }: { message: string; retry: () => void }) {
  return (
    <Message first="Something went wrong">
      <p role="alert" className="text-quiet">
        {message}
      </p>
      <TryAgain retry={retry} />
    </Message>
  );
}

const Loading = () => (
  <div className="panel min-h-64" aria-busy="true">
    <span className="sr-only">Loading</span>
  </div>
);

type Props<T> = { query: UseQueryResult<T>; list?: string; children: (data: T) => ReactNode };

/** Show the data of a request, or say why there is none. `list` is the table of a record. */
export function Loaded<T>({ query, list, children }: Props<T>) {
  if (list && query.error instanceof ApiError && query.error.status === 404)
    return <NotFound list={list} />;
  if (query.data !== undefined)
    return (
      <>
        {/* The records from before stay on the screen, so an open form keeps its text. */}
        {query.isError && (
          <div role="alert" className="panel my-3 flex items-center justify-between gap-4 py-3">
            {query.error.message}
            <TryAgain size="sm" retry={() => void query.refetch()} />
          </div>
        )}
        {children(query.data)}
      </>
    );
  if (query.isPending || query.isFetching) return <Loading />;
  return (
    <NoAnswer message={query.error?.message ?? NO_ANSWER} retry={() => void query.refetch()} />
  );
}
