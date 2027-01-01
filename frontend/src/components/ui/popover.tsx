import type * as React from "react";
import { cn } from "cn";
import { Popover as PopoverPrimitive } from "radix-ui";

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;

export function PopoverContent({
  className,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align="start"
        sideOffset={4}
        className={cn(
          "z-50 w-(--radix-popover-trigger-width) rounded-[10px] bg-white shadow-xl ring-1 ring-sea-mist",
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}
