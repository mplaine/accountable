import { Check, ChevronDown } from "lucide-react";
import { cn } from "cn";
import { useState } from "react";
import { Command, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { fieldStyle } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const SHOWN = 50;

type Option = { id: number; name: string; detail?: string | null };

type Props = {
  id: string;
  label: string;
  /** The words for no record, such as "No organization". */
  none: string;
  options: Option[];
  value: number | null;
  onChange: (value: number | null) => void;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
};

/** A list with a search, because it can hold 1,000 names. */
export function RecordPicker({ id, label, none, options, value, onChange, ...error }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const words = search.trim().toLowerCase();
  const found = options
    .filter(
      ({ name, detail }) =>
        name.toLowerCase().includes(words) || detail?.toLowerCase().includes(words),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  const chosen = options.find((option) => option.id === value);

  function choose(next: number | null) {
    onChange(next);
    setOpen(false);
  }

  return (
    <Popover
      modal
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setSearch("");
      }}
    >
      <PopoverTrigger
        id={id}
        type="button"
        aria-label={`${label}: ${chosen?.name ?? none}`}
        className={cn(fieldStyle, "flex h-9 items-center justify-between gap-2")}
        {...error}
      >
        <span className={cn("truncate", !chosen && "text-quiet")}>{chosen?.name ?? none}</span>
        <ChevronDown className="size-4 shrink-0 text-quiet" aria-hidden />
      </PopoverTrigger>
      <PopoverContent>
        <Command shouldFilter={false} label={label}>
          <CommandInput placeholder="Search" value={search} onValueChange={setSearch} />
          <CommandList>
            {!words && (
              <CommandItem value="none" onSelect={() => choose(null)}>
                <span className="text-quiet">{none}</span>
                {value === null && <Check className="size-4" aria-hidden />}
              </CommandItem>
            )}
            {found.slice(0, SHOWN).map((option) => (
              <CommandItem
                key={option.id}
                value={String(option.id)}
                onSelect={() => choose(option.id)}
              >
                <span className="min-w-0">
                  <span className="block truncate">{option.name}</span>
                  {option.detail && (
                    <span className="block truncate text-xs text-quiet">{option.detail}</span>
                  )}
                </span>
                {option.id === value && <Check className="size-4 shrink-0" aria-hidden />}
              </CommandItem>
            ))}
          </CommandList>
          {(found.length === 0 || found.length > SHOWN) && (
            <p className="px-3 pt-1 pb-3 text-[13px] text-quiet" role="status">
              {found.length === 0
                ? "No match."
                : `${(found.length - SHOWN).toLocaleString("en-US")} more. Type to find one.`}
            </p>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}
