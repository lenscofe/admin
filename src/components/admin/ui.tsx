import type { ReactNode } from "react";
import { Link } from "react-router";
import type { OrderStatus } from "@/api/types";
import { STATUS_LABEL } from "@/lib/orders/status";
import { cn } from "@/lib/utils";

/** Sets the browser tab title (React 19 hoists <title> into <head>). */
export function PageTitle({ children }: { children: string }) {
  return <title>{`${children} · LENS Admin`}</title>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {subtitle && <p className="text-sm text-fog">{subtitle}</p>}
        <h1 className="mt-1 text-[34px] font-bold tracking-[-0.035em]">{title}</h1>
      </div>
      {actions}
    </div>
  );
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="flex min-h-11 items-center self-start text-[17px] text-accent-strong">
      ‹ {children}
    </Link>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-[18px] bg-white", className)}>{children}</div>;
}

const CHIP: Record<OrderStatus, string> = {
  new: "bg-[#FDECE4] text-[#9A3F1C]",
  confirmed: "bg-[#E8F0FE] text-[#1F4FB0]",
  packing: "bg-[#FFF4D6] text-[#7A5600]",
  out_for_delivery: "bg-[#E6F4EA] text-[#1E6B37]",
  ready_for_pickup: "bg-[#E6F4EA] text-[#1E6B37]",
  completed: "bg-mist text-fog",
  cancelled: "bg-mist text-fog line-through",
};

export function StatusChip({ status }: { status: OrderStatus }) {
  return (
    <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", CHIP[status])}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-[18px] bg-white p-12 text-center text-fog">{children}</div>;
}

/** Sticky dark bar at the bottom of forms: status text on the left, primary action on the right. */
export function SaveBar({ status, error, children }: { status: ReactNode; error?: boolean; children?: ReactNode }) {
  return (
    <div className="sticky bottom-20 z-30 flex flex-wrap items-center gap-3 rounded-2xl bg-graphite p-2.5 pl-4 text-white shadow-[0_10px_30px_rgba(0,0,0,0.25)] md:bottom-4">
      <span role="status" className={cn("min-w-0 flex-1 text-sm", error && "text-red-300")}>
        {status}
      </span>
      {children}
    </div>
  );
}

/**
 * Bottom sheet on phones, centred dialog on larger screens. Closes on Cancel, Escape or a tap
 * outside. Focus moves to Cancel unless `focusCancel` is false (e.g. a form focuses its first field).
 */
export function Sheet({
  title,
  titleId,
  onClose,
  focusCancel = true,
  children,
}: {
  title: string;
  titleId: string;
  onClose: () => void;
  focusCancel?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 md:items-center"
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[85dvh] w-full max-w-[560px] overflow-y-auto rounded-t-[22px] bg-mist p-4 pb-[max(2rem,env(safe-area-inset-bottom))] md:rounded-[22px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3.5 flex items-center justify-between">
          <h2 id={titleId} className="text-xl font-bold">
            {title}
          </h2>
          <button
            type="button"
            autoFocus={focusCancel}
            onClick={onClose}
            className="min-h-11 text-[16px] font-medium text-accent-strong"
          >
            Cancel
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
