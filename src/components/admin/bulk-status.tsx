import { useSetBulkStatus } from "@/api/hooks/orders";
import { errorMessage } from "@/api/errors";
import type { BulkStatus } from "@/api/types";
import { useToast } from "@/components/ui/toast-context";

const LABELS: Record<BulkStatus, string> = { new: "New", quoted: "Quote sent", won: "Won", lost: "Lost" };

export function BulkStatusSelect({ id, status }: { id: string; status: BulkStatus }) {
  const toast = useToast();
  const mutation = useSetBulkStatus();
  const value = mutation.isPending ? mutation.variables.status : status;
  return (
    <select
      aria-label="Request status"
      value={value}
      disabled={mutation.isPending}
      onChange={(e) =>
        mutation.mutate(
          { id, status: e.target.value as BulkStatus },
          { onError: (err) => toast.show(errorMessage(err), "error") },
        )
      }
      className="min-h-11 flex-1 rounded-xl border border-silver bg-white px-3 text-sm font-semibold"
    >
      {(Object.keys(LABELS) as BulkStatus[]).map((s) => (
        <option key={s} value={s}>
          {LABELS[s]}
        </option>
      ))}
    </select>
  );
}
