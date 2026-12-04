import { Link, useSearchParams } from "react-router";
import { useDashboard, useOrders } from "@/api/hooks/orders";
import type { AdminOrderListItem, Dashboard, OrderFilter, OrderStatus } from "@/api/types";
import { OrderActions } from "@/components/admin/order-actions";
import { QueryState } from "@/components/admin/query-state";
import { Card, Empty, PageHeader, PageTitle, StatusChip } from "@/components/admin/ui";
import { formatDay, formatShort } from "@/lib/dates";
import { formatEtb, formatGrams } from "@/lib/money";
import { isOrderStatus, nextStatus } from "@/lib/orders/status";
import { cn } from "@/lib/utils";

const FILTERS: { key: OrderFilter; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "new", label: "New" },
  { key: "confirmed", label: "Confirmed" },
  { key: "packing", label: "Packing" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "ready_for_pickup", label: "Ready for pickup" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All" },
];

function parseFilter(value: string | null): OrderFilter {
  return value === "all" || (value !== null && isOrderStatus(value)) ? value : "open";
}

export default function OrdersPage() {
  const [params] = useSearchParams();
  const filter = parseFilter(params.get("status"));
  const dashboard = useDashboard();
  const orders = useOrders(filter);
  const counts = dashboard.data?.openCounts;
  const openCount = counts ? Object.values(counts).reduce((a, b) => a + (b ?? 0), 0) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageTitle>Orders</PageTitle>
      <PageHeader title="Orders" subtitle={formatDay(new Date())} />

      <Stats data={dashboard.data} />

      <nav
        aria-label="Filter orders"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
      >
        {FILTERS.map((f) => {
          const n = f.key === "open" ? openCount : counts?.[f.key as OrderStatus];
          const active = f.key === filter;
          return (
            <Link
              key={f.key}
              to={f.key === "open" ? "/" : `/?status=${f.key}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium",
                active ? "border-graphite bg-graphite text-white" : "border-silver bg-white",
              )}
            >
              {f.label}
              {n !== undefined && <span className="ml-1.5 opacity-60">{n}</span>}
            </Link>
          );
        })}
      </nav>

      <QueryState query={orders}>
        {(list) =>
          list.length === 0 ? (
            <Empty>No orders here yet.</Empty>
          ) : (
            <ul className={cn("flex flex-col gap-2.5 transition-opacity", orders.isPlaceholderData && "opacity-60")}>
              {list.map((o) => (
                <li key={o.id}>
                  <OrderRow order={o} />
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
      <p className="text-[13px] text-fog">
        Each step sends the customer an automatic Telegram update (for Telegram orders). This list refreshes by itself.
      </p>
    </div>
  );
}

function OrderRow({ order: o }: { order: AdminOrderListItem }) {
  return (
    <Card className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4 md:px-5">
      <Link to={`/orders/${o.id}`} className="flex min-w-0 flex-[1_1_260px] flex-col gap-0.5 hover:opacity-80">
        <span className="flex items-center gap-2 text-[15px] font-semibold">
          {o.code}
          <span className="font-normal text-fog">· {o.fulfillment === "delivery" ? "Delivery" : "Pickup"}</span>
        </span>
        <span className="truncate text-sm">
          {o.items.map((i) => `${i.quantity} × ${i.productName} ${formatGrams(i.sizeGrams)}`).join(", ")}
        </span>
        <span className="text-[13px] text-fog">
          {o.customerName} · {formatShort(o.createdAt)} · via {o.channel === "telegram" ? "Telegram" : "website"}
        </span>
      </Link>
      <span className="text-[15px] font-semibold">{formatEtb(o.totalCents)}</span>
      <StatusChip status={o.status} />
      <OrderActions
        orderId={o.id}
        status={o.status}
        next={nextStatus(o.status, o.fulfillment)}
        phone={o.customerPhone}
      />
    </Card>
  );
}

function Stats({ data }: { data: Dashboard | undefined }) {
  const dash = (v: string | undefined) => v ?? "–";
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="Orders today" value={dash(data && String(data.ordersToday))} />
      <Stat
        label="Revenue today"
        value={dash(data && formatEtb(data.revenueTodayCents))}
        sub="Cash on delivery / pickup"
      />
      <Stat
        label="Waiting for you"
        value={dash(data && String(data.waiting))}
        sub="New orders to confirm"
        highlight={!!data && data.waiting > 0}
      />
      <Stat
        label="Low stock"
        value={dash(data && String(data.lowStock.length))}
        sub={
          data
            ? data.lowStock
                .slice(0, 2)
                .map((s) => `${s.name} ${formatGrams(s.sizeGrams)}`)
                .join(", ") || "All good"
            : undefined
        }
      />
    </div>
  );
}

function Stat({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <Card className={cn("min-w-0 p-5", highlight && "ring-2 ring-accent")}>
      <p className="text-[13px] text-fog">{label}</p>
      <p className="mt-1.5 text-[22px] leading-tight font-bold tracking-[-0.03em] sm:text-[26px] md:text-[30px]">
        {value}
      </p>
      {sub && <p className="mt-1 truncate text-xs text-fog">{sub}</p>}
    </Card>
  );
}
