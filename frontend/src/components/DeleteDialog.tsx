import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError, type Kind } from "@/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import type { DeleteMessage } from "@/lib/messages";

type Props = {
  kind: Kind;
  id: number;
  /** Read the record again and return the question, so its counts are correct. */
  ask: () => Promise<DeleteMessage>;
  onClose: () => void;
  onDeleted?: () => void;
};

export function DeleteDialog({ kind, id, ask, onClose, onDeleted }: Props) {
  const client = useQueryClient();
  const question = useQuery({ queryKey: ["question", kind, id], queryFn: ask, gcTime: 0 });
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState("");

  async function remove() {
    if (deleting) return;
    setDeleting(true);
    setProblem("");
    try {
      await api.remove(kind, id);
    } catch (error) {
      // Somebody deleted the record in another tab, so there is nothing left to do.
      if (!(error instanceof ApiError && error.status === 404)) {
        setDeleting(false);
        setProblem(error instanceof ApiError ? error.message : String(error));
        return;
      }
    }
    onDeleted?.();
    // The page of the deleted record can still be on the screen. It must not read that record again.
    await client.invalidateQueries({
      predicate: ({ queryKey: [first, second] }) =>
        first !== "question" && !(first === kind && second === id),
    });
    onClose();
  }

  if (!question.data && !question.error) return null;
  return (
    <Dialog open onOpenChange={(open) => open || onClose()}>
      <DialogContent role="alertdialog">
        <DialogTitle>{question.data?.title ?? "This record cannot be deleted now"}</DialogTitle>
        <DialogDescription>{question.data?.detail ?? question.error?.message}</DialogDescription>
        <p role="alert" className="mt-2 text-raspberry empty:hidden">
          {problem}
        </p>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          {question.data && (
            <Button variant="destructive" onClick={remove}>
              Delete
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
