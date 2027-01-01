import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { api, type Deal, type Stage } from "@/api";
import { Figure } from "@/components/Figure";
import { PageTitle } from "@/components/Page";
import { Loaded } from "@/components/States";
import { Button } from "@/components/ui/button";
import { tellNewCustomer } from "@/components/ui/sonner";
import { figures, isClosed, moveCard } from "@/lib/deals";
import { money, today } from "@/lib/format";
import { DealForm } from "./forms/DealForm";
import { Board } from "./pipeline/Board";

type Move = { id: number; stage: Stage; above: number | null };

export function Pipeline() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["deals"], queryFn: api.deals });
  // The moves that the backend has not saved yet, in the order the salesperson made them.
  const [waiting, setWaiting] = useState<Move[]>([]);
  const last = useRef(Promise.resolve());
  const [adding, setAdding] = useState<Stage | null>(null);
  const now = today();
  const after = (deals: Deal[], move: Move) =>
    moveCard(deals, move.id, move.stage, move.above, now);

  async function save(move: Move) {
    try {
      const { new_customer } = await api.move(move.id, move.stage, move.above);
      client.setQueryData<Deal[]>(["deals"], (deals) => deals && after(deals, move));
      tellNewCustomer(new_customer);
    } catch (error) {
      toast.error((error as Error).message);
    }
    // The board shows the saved deals and the moves that wait. A move that fails leaves the list, so its card goes back.
    setWaiting((moves) => moves.filter((one) => one !== move));
    void client.invalidateQueries();
  }

  function move(id: number, stage: Stage, above: number | null) {
    const next = { id, stage, above };
    setWaiting((moves) => [...moves, next]);
    last.current = last.current.then(() => save(next));
  }

  return (
    <div className="flex h-[calc(100vh-16px)] min-h-105 flex-col pt-4">
      <Loaded query={query}>
        {(saved) => {
          const deals = waiting.reduce(after, saved);
          const open = figures(deals.filter((deal) => !isClosed(deal.stage)));
          return (
            <>
              <div className="flex items-end justify-between gap-6 pt-1.5 pb-4.5">
                <PageTitle>Pipeline</PageTitle>
                <dl className="flex gap-6 min-[1400px]:gap-9">
                  <Figure label="Open pipeline">{money(open.value)}</Figure>
                  <Figure label="Expected revenue">{money(open.expected)}</Figure>
                </dl>
              </div>
              {deals.length === 0 && (
                <div className="panel mb-3 flex items-center gap-4">
                  <p className="font-serif text-2xl">No deals yet.</p>
                  <p className="flex-1 text-quiet">Add a deal in any column.</p>
                  <Button onClick={() => setAdding("New")}>Add deal</Button>
                </div>
              )}
              <Board deals={deals} today={now} onMove={move} onAdd={setAdding} />
            </>
          );
        }}
      </Loaded>
      {adding && <DealForm stage={adding} onClose={() => setAdding(null)} />}
    </div>
  );
}
