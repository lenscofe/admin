import { useState } from "react";
import { useChangeOrderStatus } from "@/api/hooks/orders";
import { errorMessage } from "@/api/errors";
import type { OrderStatus } from "@/api/types";
import { ACTION_LABEL, isFinal } from "@/lib/orders/status";
import { cn } from "@/lib/utils";

/**
 * The big "next step" button for an order, with a call button and (on the detail page) cancel.
 * `next` and `canCancel` come from the API's `allowedNext` where available.
 */
export function OrderActions({
  orderId,
  status,
  next,
  canCancel = false,
  phone,
  showCancel = false,
}: {
  orderId: string;
  status: OrderStatus;
  next: OrderStatus | null;
  canCancel?: boolean;
  phone?: string;
  showCancel?: boolean;
}) {
  const change = useChangeOrderStatus();
  const [error, setError] = useState<string | null>(null);

  function go(to: OrderStatus) {
    if (to === "cancelled" && !window.confirm("Cancel this order? Stock will be returned.")) return;
    setError(null);
    change.mutate({ id: orderId, status: to }, { onError: (err) => setError(errorMessage(err)) });
  }

  if (isFinal(status)) {
    return (
      <span className="min-w-[170px] text-center text-sm text-fog">
        {status === "completed" ? "Completed ✓" : "Cancelled"}
      </span>
    );
  }

  const pending = change.isPending;
  return (
    <div className="flex w-full flex-col gap-1.5 md:w-auto">
      <div className="flex gap-2">
        {phone && (
          <a
            href={`tel:${phone}`}
            aria-label="Call customer"
            className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-mist text-graphite md:size-11"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
            </svg>
          </a>
        )}
        {next && (
          <button
            type="button"
            disabled={pending}
            onClick={() => go(next)}
            className="min-h-12 flex-1 rounded-xl bg-accent px-5 text-[15px] font-semibold text-ink disabled:opacity-50 md:min-h-11 md:min-w-[170px]"
          >
            {pending && change.variables?.status === next ? "Updating…" : ACTION_LABEL[next]}
          </button>
        )}
        {showCancel && canCancel && (
          <button
            type="button"
            disabled={pending}
            onClick={() => go("cancelled")}
            className={cn(
              "min-h-12 rounded-xl border border-silver px-4 text-[15px] font-medium text-red-700 disabled:opacity-50 md:min-h-11",
              !next && "flex-1 md:flex-none",
            )}
          >
            {pending && change.variables?.status === "cancelled" ? "Cancelling…" : "Cancel"}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-[13px] text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
