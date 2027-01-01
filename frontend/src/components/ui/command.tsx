import type * as React from "react";
import { Command as CommandPrimitive } from "cmdk";
import { cn } from "cn";
import { SearchIcon } from "lucide-react";

export const Command = CommandPrimitive;

export function CommandInput({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div className="flex items-center gap-1 px-3 pt-1">
      <SearchIcon className="size-4 shrink-0 text-quiet" aria-hidden />
      <CommandPrimitive.Input
        className={cn(
          "h-9 w-full bg-transparent px-1.5 -outline-offset-2 placeholder:text-quiet",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export function CommandList({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      className={cn("max-h-56 scroll-py-1 overflow-y-auto p-1", className)}
      {...props}
    />
  );
}

export function CommandItem({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      className={cn(
        "flex cursor-default items-center justify-between gap-2 rounded-md px-2 py-1.5 select-none data-[selected=true]:bg-lane",
        className,
      )}
      {...props}
    />
  );
}
