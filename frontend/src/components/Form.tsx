import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { ApiError } from "@/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

const Errors = createContext<Record<string, string>>({});

type Props = {
  title: string;
  /** Save the record. The dialog closes after a success. */
  onSave: () => Promise<void>;
  onClose: () => void;
  children: ReactNode;
};

/** A form in a dialog. After a failed save, it stays open and keeps its text. */
export function FormDialog({ title, onSave, onClose, children }: Props) {
  const client = useQueryClient();
  const form = useRef<HTMLFormElement>(null);
  const saving = useRef(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  function show(wrong: Record<string, string>) {
    // React draws the messages at once, so that the first wrong field can take the focus.
    flushSync(() => setErrors(wrong));
    form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving.current) return;
    setMessage("");
    const wrong = wrongFields(form.current!);
    if (Object.keys(wrong).length > 0) return show(wrong);
    saving.current = true;
    try {
      await onSave();
      await client.invalidateQueries();
      onClose();
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      show(error.fields);
      setMessage(error.message);
    } finally {
      saving.current = false;
    }
  }

  return (
    <Dialog open onOpenChange={(open) => open || onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{title}</DialogTitle>
        <form ref={form} noValidate onSubmit={save} className="mt-5 grid gap-4">
          <Errors value={errors}>{children}</Errors>
          <div className="mt-2 flex items-center justify-end gap-2">
            <p role="alert" className="mr-auto text-raspberry">
              {message}
            </p>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Each control names its own rules and its own message. The backend checks every value again. */
function wrongFields(form: HTMLFormElement) {
  const wrong: Record<string, string> = {};
  for (const control of form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    "[data-problem]",
  )) {
    const text = control.value.trim();
    const limit = control instanceof HTMLTextAreaElement ? 5000 : 200;
    if (!control.validity.valid || (control.required && !text) || text.length > limit)
      wrong[control.name] = control.dataset.problem!;
  }
  return wrong;
}

type FieldProps = {
  name: string;
  label: string;
  /** The message for a wrong value. */
  problem?: string;
  children: (control: {
    id: string;
    name: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
    "data-problem"?: string;
  }) => ReactNode;
};

/** A label, its control, and the message beside it. */
export function Field({ name, label, problem, children }: FieldProps) {
  const id = useId();
  const error = useContext(Errors)[name];
  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children({
        id,
        name,
        "aria-invalid": Boolean(error),
        "aria-describedby": error && `${id}-error`,
        "data-problem": problem,
      })}
      {error && (
        <p id={`${id}-error`} className="text-[13px] text-raspberry">
          {error}
        </p>
      )}
    </div>
  );
}
