import { useParams } from "react-router";
import { useOrder } from "@/api/hooks/orders";
import type { AdminOrderDetail } from "@/api/types";
import { OrderActions } from "@/components/admin/order-actions";
import { QueryState } from "@/components/admin/query-state";
import { BackLink, Card, Empty, PageTitle, StatusChip } from "@/components/admin/ui";
import { formatFull } from "@/lib/dates";
import { formatEtb, formatGrams } from "@/lib/money";
import { STATUS_LABEL, sourceLabel } from "@/lib/orders/status";

export default function OrderDetailPage() {
  const { id = "" } = useParams();
  const order = useOrder(id);
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-5">
      <BackLink to="/">Orders</BackLink>
      <QueryState query={order} notFound={<Empty>This order doesn&apos;t exist.</Empty>}>
        {(o) => <OrderDetail order={o} />}
      </QueryState>
    </div>
  );
}

function OrderDetail({ order }: { order: AdminOrderDetail }) {
  const next = order.allowedNext.find((s) => s !== "cancelled") ?? null;
  const canCancel = order.allowedNext.includes("cancelled");
  return (
    <>
      <PageTitle>{`Order ${order.code}`}</PageTitle>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[34px] font-bold tracking-[-0.035em]">{order.code}</h1>
        <StatusChip status={order.status} />
      </div>

      <Card className="p-5">
        <OrderActions
          orderId={order.id}
          status={order.status}
          next={next}
          canCancel={canCancel}
          phone={order.customer.phone}
          showCancel
        />
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[13px] font-semibold text-fog">CUSTOMER</h2>
          <p className="mt-2 text-[17px] font-semibold">{order.customer.name}</p>
          <a href={`tel:${order.customer.phone}`} className="text-[15px] text-accent-strong">
            {order.customer.phone}
          </a>
          {order.customer.telegramUsername && (
            <p className="text-[15px] text-fog">
              <a href={`https://t.me/${order.customer.telegramUsername}`} target="_blank" rel="noreferrer">
                @{order.customer.telegramUsername}
              </a>
            </p>
          )}
          <h2 className="mt-5 text-[13px] font-semibold text-fog">
            {order.fulfillment === "delivery" ? "DELIVERY ADDRESS" : "PICKUP"}
          </h2>
          <p className="mt-1 text-[15px] whitespace-pre-line">
            {order.fulfillment === "delivery" ? order.deliveryAddress : "Customer collects at the shop"}
          </p>
          {order.notes && (
            <>
              <h2 className="mt-5 text-[13px] font-semibold text-fog">NOTES</h2>
              <p className="mt-1 text-[15px] whitespace-pre-line">{order.notes}</p>
            </>
          )}
          <p className="mt-5 text-[13px] text-fog">
            Placed {formatFull(order.createdAt)} via {order.channel === "telegram" ? "Telegram" : "the website"}
          </p>
        </Card>

        <Card className="p-5">
          <h2 className="text-[13px] font-semibold text-fog">ITEMS</h2>
          <ul className="mt-2 flex flex-col gap-2 text-[15px]">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span>
                  {i.quantity} × {i.productName} <span className="text-fog">{formatGrams(i.sizeGrams)}</span>
                </span>
                <span className="whitespace-nowrap">{formatEtb(i.unitPriceCents * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 flex flex-col gap-1 border-t border-mist pt-3 text-[15px]">
            <div className="flex justify-between text-fog">
              <dt>Subtotal</dt>
              <dd>{formatEtb(order.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between text-fog">
              <dt>Delivery</dt>
              <dd>{order.deliveryFeeCents ? formatEtb(order.deliveryFeeCents) : "Free"}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>Total · cash</dt>
              <dd>{formatEtb(order.totalCents)}</dd>
            </div>
          </dl>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="text-[13px] font-semibold text-fog">HISTORY</h2>
        <ol className="mt-3 flex flex-col gap-2.5 text-[15px]">
          {order.history.map((h, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-2">
              <span>
                {STATUS_LABEL[h.toStatus]}
                <span className="text-fog"> · {h.actor ?? sourceLabel(h.source)}</span>
              </span>
              <span className="text-[13px] text-fog">{formatFull(h.createdAt)}</span>
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}
