import type { Fulfillment, OrderStatus } from "@/api/types";

/**
 * Order lifecycle labels. The API is the source of truth for which transitions are allowed
 * (`allowedNext` on the order detail); `nextStatus` mirrors it for the list's quick action.
 *
 *   delivery: new → confirmed → packing → out_for_delivery → completed
 *   pickup:   new → confirmed → packing → ready_for_pickup → completed
 *   any non-final status → cancelled
 */

export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "packing",
  "out_for_delivery",
  "ready_for_pickup",
  "completed",
  "cancelled",
] as const satisfies readonly OrderStatus[];

const FLOW: Record<Fulfillment, OrderStatus[]> = {
  delivery: ["new", "confirmed", "packing", "out_for_delivery", "completed"],
  pickup: ["new", "confirmed", "packing", "ready_for_pickup", "completed"],
};

export function isFinal(status: OrderStatus): boolean {
  return status === "completed" || status === "cancelled";
}

/** The next forward step, or null when the order is finished. */
export function nextStatus(current: OrderStatus, fulfillment: Fulfillment): OrderStatus | null {
  const flow = FLOW[fulfillment];
  const i = flow.indexOf(current);
  if (i === -1 || i === flow.length - 1) return null;
  return flow[i + 1] ?? null;
}

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "New",
  confirmed: "Confirmed",
  packing: "Packing",
  out_for_delivery: "Out for delivery",
  ready_for_pickup: "Ready for pickup",
  completed: "Completed",
  cancelled: "Cancelled",
};

/** Label for the staff button that moves an order *into* the given status. */
export const ACTION_LABEL: Record<OrderStatus, string> = {
  new: "",
  confirmed: "Confirm order",
  packing: "Start packing",
  out_for_delivery: "Send out",
  ready_for_pickup: "Mark ready",
  completed: "Mark completed",
  cancelled: "Cancel order",
};

/** Where a status change came from, for the order history. */
export function sourceLabel(source: string): string {
  switch (source) {
    case "telegram-staff":
      return "Telegram staff group";
    case "admin":
      return "Admin";
    case "website":
      return "Website";
    case "telegram":
      return "Telegram";
    default:
      return source;
  }
}
