import { useLocation, useParams } from "react-router";
import { useProduct } from "@/api/hooks/products";
import { ProductForm } from "@/components/admin/product-form";
import { QueryState } from "@/components/admin/query-state";
import { BackLink, Empty, PageTitle } from "@/components/admin/ui";

const heading = "text-[34px] font-bold tracking-[-0.035em]";

export function NewProductPage() {
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-4 xl:max-w-[1480px]">
      <PageTitle>New coffee</PageTitle>
      <BackLink to="/products">Products</BackLink>
      <h1 className={heading}>New coffee</h1>
      <ProductForm product={null} />
    </div>
  );
}

export default function EditProductPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const product = useProduct(id);
  const message = (location.state as { message?: string } | null)?.message;
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-4 xl:max-w-[1480px]">
      <BackLink to="/products">Products</BackLink>
      <QueryState query={product} notFound={<Empty>This coffee doesn&apos;t exist.</Empty>}>
        {(p) => (
          <>
            <PageTitle>{p.name}</PageTitle>
            <h1 className={heading}>{p.name}</h1>
            {/* Remount when switching products so the form starts from that product. */}
            <ProductForm key={p.id} product={p} initialMessage={message} />
          </>
        )}
      </QueryState>
    </div>
  );
}
