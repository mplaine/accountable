import type * as React from "react";
import { cn } from "cn";

export const fieldStyle =
  "w-full min-w-0 rounded-[10px] border border-field bg-white px-3 text-sm placeholder:text-quiet disabled:bg-page disabled:text-quiet aria-invalid:border-raspberry";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(fieldStyle, "h-9", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea rows={3} className={cn(fieldStyle, "py-2", className)} {...props} />;
}
