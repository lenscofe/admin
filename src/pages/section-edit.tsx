import { useParams } from "react-router";
import { useSection } from "@/api/hooks/content";
import { useProducts } from "@/api/hooks/products";
import { PageLoading, QueryState } from "@/components/admin/query-state";
import { SectionEditor } from "@/components/admin/section-editor";
import { BackLink, Empty, PageTitle } from "@/components/admin/ui";
import { sectionLabel } from "@/lib/content/sections";

export default function SectionEditPage() {
  const { id = "" } = useParams();
  const section = useSection(id);
  const needsProducts = section.data?.type === "product_tiles";
  const products = useProducts({ enabled: needsProducts });

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-4">
      <BackLink to="/website">Website</BackLink>
      <QueryState query={section} notFound={<Empty>This section was deleted.</Empty>}>
        {(s) => {
          const label = sectionLabel(s.type);
          if (needsProducts && products.isPending) return <PageLoading />;
          return (
            <>
              <PageTitle>{`Edit ${label.toLowerCase()}`}</PageTitle>
              <h1 className="text-[28px] font-bold tracking-[-0.03em]">Edit {label.toLowerCase()}</h1>
              <SectionEditor
                key={s.id}
                section={s}
                products={(products.data ?? []).map((p) => ({ slug: p.slug, name: p.name }))}
              />
            </>
          );
        }}
      </QueryState>
    </div>
  );
}
