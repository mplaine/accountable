import { memo, type CSSProperties } from "react";
import { cn } from "cn";
import {
  DragDropContext,
  Draggable,
  Droppable,
  type DraggableProvided,
  type DraggableStateSnapshot,
  type DropResult,
} from "@hello-pangea/dnd";
import { Plus } from "lucide-react";
import { Link } from "react-router";
import { Virtuoso, type Components } from "react-virtuoso";
import type { Deal, Stage } from "@/api";
import { Late } from "@/components/Badges";
import { Button } from "@/components/ui/button";
import { cardsIn, closeDate, figures, isLate, STAGES } from "@/lib/deals";
import { day, money } from "@/lib/format";

type Props = {
  deals: Deal[];
  today: string;
  /** `above` is the card below the new place, or null for the end of the column. */
  onMove: (id: number, stage: Stage, above: number | null) => void;
  onAdd: (stage: Stage) => void;
};

/** This component draws the board. It makes no request itself. */
export function Board({ deals, today, onMove, onAdd }: Props) {
  function drop({ draggableId, source, destination }: DropResult) {
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index)
      return;
    const id = Number(draggableId);
    const stage = destination.droppableId as Stage;
    const others = cardsIn(deals, stage).filter((card) => card.id !== id);
    onMove(id, stage, others[destination.index]?.id ?? null);
  }

  return (
    <DragDropContext onDragEnd={drop}>
      <div className="grid min-h-0 flex-1 grid-cols-6 gap-2">
        {STAGES.map((stage) => (
          <Column
            key={stage.name}
            {...stage}
            cards={cardsIn(deals, stage.name)}
            today={today}
            onAdd={onAdd}
          />
        ))}
      </div>
    </DragDropContext>
  );
}

type ColumnProps = (typeof STAGES)[number] & {
  cards: Deal[];
  today: string;
  onAdd: (stage: Stage) => void;
};

function Column({ name, color, ink, cards, today, onAdd }: ColumnProps) {
  const { count, value, expected } = figures(cards);
  const clone = (
    provided: DraggableProvided,
    snapshot: DraggableStateSnapshot,
    { source }: { source: { index: number } },
  ) => (
    <Card
      deal={cards[source.index]}
      today={today}
      provided={provided}
      dragging={snapshot.isDragging}
    />
  );
  return (
    <section
      aria-label={name}
      className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[14px] bg-lane"
    >
      <header className="px-3.5 pt-[11px] pb-3" style={{ background: color, color: ink }}>
        <h2 className="flex justify-between text-[15px]">
          {name} <span className="mono">{count}</span>
        </h2>
        {/* A total of a billion dollars or more gets smaller digits, so it fits in the column. */}
        <div
          className={cn(
            "mono text-[19px] leading-normal font-semibold tracking-[-0.04em]",
            value > 999_999_999 && "text-[14px] leading-[28.5px]",
          )}
        >
          {money(value)}
        </div>
        <small className="text-[12.5px]">
          Expected <span className="mono">{money(expected)}</span>
        </small>
      </header>
      <Button
        variant="ghost"
        size="text"
        className="m-1.5 gap-1.5 p-[7px] hover:bg-panel"
        onClick={() => onAdd(name)}
        aria-label={`Add deal in ${name}`}
      >
        <Plus aria-hidden /> Add deal
      </Button>
      <Droppable droppableId={name} mode="virtual" renderClone={clone}>
        {(provided, snapshot) => (
          <div {...provided.droppableProps} className="min-h-0 flex-1">
            <Virtuoso
              scrollerRef={(element) => provided.innerRef(element as HTMLElement | null)}
              style={{ height: "100%" }}
              className="no-scrollbar"
              // Tab goes to the cards. The list itself is no control, and it shows no outline.
              tabIndex={-1}
              // The drag library needs the cards just outside the visible area.
              increaseViewportBy={400}
              data={cards}
              computeItemKey={(_, deal) => deal.id}
              context={{ room: snapshot.isUsingPlaceholder }}
              components={parts}
              itemContent={(index, deal) => (
                <Draggable draggableId={String(deal.id)} index={index}>
                  {(provided) => <Card deal={deal} today={today} provided={provided} />}
                </Draggable>
              )}
            />
          </div>
        )}
      </Droppable>
    </section>
  );
}

const parts: Components<Deal, { room: boolean }> = {
  // A dragged card leaves an empty place in its column. This place keeps the height of the card.
  // The list measures each card through the data attributes.
  Item: ({
    children,
    style,
    "data-index": index,
    "data-item-index": itemIndex,
    "data-known-size": height,
  }) => (
    <div
      data-index={index}
      data-item-index={itemIndex}
      data-known-size={height}
      className="empty:min-h-(--height)"
      style={{ ...style, "--height": `${height}px` } as CSSProperties}
    >
      {children}
    </div>
  ),
  // A card from another column needs room at the end.
  Footer: ({ context }) => <div style={{ height: context.room ? 96 : 6 }} />,
};

type CardProps = { deal: Deal; today: string; provided: DraggableProvided; dragging?: boolean };

const Card = memo(function Card({
  deal,
  today,
  provided: { innerRef, draggableProps, dragHandleProps },
  dragging,
}: CardProps) {
  const late = isLate(deal, today);
  const date = closeDate(deal);
  return (
    <div
      ref={innerRef}
      {...draggableProps}
      {...dragHandleProps}
      role="group"
      aria-label={deal.name}
      // The space between the cards is inside the card, because the list measures no margins.
      className="group px-1.5 pb-1.5 outline-none"
    >
      <div
        className={cn(
          "rounded-[10px] bg-panel p-2.5 group-focus-visible:outline-2 group-focus-visible:-outline-offset-2 group-focus-visible:outline-ink",
          dragging && "shadow-xl ring-1 ring-dark-edge",
        )}
      >
        <Link
          to={`/deals/${deal.id}`}
          draggable={false}
          className="line-clamp-2 leading-[1.3] font-semibold wrap-anywhere hover:underline"
        >
          {deal.name}
        </Link>
        <p className="mt-0.5 flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5 text-[12.5px] text-quiet">
          <span className="line-clamp-2 wrap-anywhere">{deal.organization_name}</span>
          {late && <Late className="px-[7px] leading-[17px]" />}
        </p>
        <p className="mono mt-[7px] flex flex-wrap items-center justify-between gap-x-1 text-[12px] tracking-[-0.04em]">
          <strong className="text-[13px] font-semibold min-[1400px]:text-[14px]">
            {money(deal.value)}
          </strong>
          <span className={late ? "font-semibold text-alert" : "text-quiet"}>
            {date && day(date)}
          </span>
        </p>
      </div>
    </div>
  );
});
