import { useBulkRequests } from "@/api/hooks/orders";
import { BulkStatusSelect } from "@/components/admin/bulk-status";
import { QueryState } from "@/components/admin/query-state";
import { Card, Empty, PageHeader, PageTitle } from "@/components/admin/ui";
import { formatFull } from "@/lib/dates";

export default function BulkPage() {
  const requests = useBulkRequests();
  return (
    <div className="flex flex-col gap-5">
      <PageTitle>Bulk requests</PageTitle>
      <PageHeader title="Bulk requests" subtitle="Cafés, offices and resellers asking for a quote" />
      <QueryState query={requests}>
        {(list) =>
          list.length === 0 ? (
            <Empty>No bulk requests yet.</Empty>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-3.5">
              {list.map((r) => (
                <Card key={r.id} className="flex flex-col gap-2 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[17px] font-semibold">{r.businessName}</span>
                    <span className="shrink-0 text-xs text-fog">{formatFull(r.createdAt)}</span>
                  </div>
                  <span className="text-sm text-fog">
                    {r.contactName ? `${r.contactName} · ` : ""}
                    {r.phone}
                  </span>
                  <span className="text-[28px] font-bold tracking-[-0.03em]">
                    {r.quantityKg} kg{" "}
                    <span className="text-[15px] font-medium text-fog">{r.coffeePreference ?? "Mixed"}</span>
                  </span>
                  {r.notes && <p className="text-sm whitespace-pre-line text-fog">{r.notes}</p>}
                  <div className="mt-1.5 flex gap-2">
                    <a
                      href={`tel:${r.phone}`}
                      className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-accent text-sm font-semibold text-ink"
                    >
                      Call
                    </a>
                    <BulkStatusSelect id={r.id} status={r.status} />
                  </div>
                </Card>
              ))}
            </div>
          )
        }
      </QueryState>
    </div>
  );
}
