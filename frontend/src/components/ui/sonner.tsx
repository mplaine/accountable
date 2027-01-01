import { CircleCheckIcon, TriangleAlertIcon } from "lucide-react";
import { Toaster as Sonner, toast } from "sonner";

/** The messages in the corner of the screen. Each one has an icon and text, so the color is not the only sign. */
export function Toaster() {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      duration={6000}
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        error: <TriangleAlertIcon className="size-4 text-raspberry" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-88 items-start gap-3 rounded-xl bg-white p-4 text-sm font-medium text-midnight shadow-xl ring-1 ring-sea-mist wrap-anywhere",
          icon: "mt-0.5 shrink-0",
        },
      }}
    />
  );
}

/** `name` is the contact whom a won deal has just made a customer. */
export function tellNewCustomer(name: string | null) {
  if (name) toast.success(`Deal won. ${name} is now a customer.`);
}
