import { Link } from "react-router";
import { useProducts } from "@/api/hooks/products";
import { ProductActiveSwitch } from "@/components/admin/product-active-switch";
import { QueryState } from "@/components/admin/query-state";
import { Card, Empty, PageHeader, PageTitle } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/button";
import { formatEtb, formatGrams } from "@/lib/money";
import { cn } from "@/lib/utils";

const LOW_STOCK = 10;

export default function ProductsPage() {
  const products = useProducts();
  return (
    <div className="flex flex-col gap-6">
      <PageTitle>Products</PageTitle>
      <PageHeader
        title="Products"
        actions={
          <ButtonLink to="/products/new" variant="dark">
            + Add coffee
          </ButtonLink>
        }
      />
      <QueryState query={products}>
        {(list) =>
          list.length === 0 ? (
            <Empty>No coffees yet. Add your first one.</Empty>
          ) : (
            <Card className="divide-y divide-mist overflow-hidden">
              {list.map((p) => {
                const active = p.variants.filter((v) => v.isActive);
                const totalStock = active.reduce((n, v) => n + v.stock, 0);
                const low = active.some((v) => v.stock < LOW_STOCK);
                return (
                  <div key={p.id} className="flex items-center gap-4 p-4">
                    <span
                      className="size-12 shrink-0 rounded-xl bg-cover bg-center"
                      style={{
                        backgroundColor: p.bagColor,
                        backgroundImage: p.imageUrl ? `url("${p.imageUrl}")` : undefined,
                      }}
                      aria-hidden
                    />
                    <Link to={`/products/${p.id}`} className="min-w-0 flex-1 hover:opacity-80">
                      <p className={cn("text-[16px] font-semibold", !p.isActive && "text-fog")}>
                        {p.name}
                        {!p.isActive && <span className="ml-2 text-xs font-medium">Hidden</span>}
                      </p>
                      <p className="text-[13px] text-fog">
                        {active
                          .map((v) => `${formatGrams(v.sizeGrams)} ${formatEtb(v.priceCents)} (${v.stock})`)
                          .join(" · ") || "No sizes on sale"}
                      </p>
                    </Link>
                    <span
                      className={cn(
                        "hidden text-[13px] font-semibold sm:block",
                        totalStock === 0 ? "text-[#9A3F1C]" : low ? "text-[#7A5600]" : "text-[#1E6B37]",
                      )}
                    >
                      {totalStock === 0 ? "Sold out" : low ? "Low stock" : "In stock"}
                    </span>
                    <ProductActiveSwitch id={p.id} active={p.isActive} name={p.name} />
                  </div>
                );
              })}
            </Card>
          )
        }
      </QueryState>
      <p className="text-[13px] text-fog">
        Switch a coffee off to hide it from the website and the Mini App immediately.
      </p>
    </div>
  );
}
