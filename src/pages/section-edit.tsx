import { useParams, useSearchParams } from "react-router";
import { usePages, useSection } from "@/api/hooks/content";
import { useProducts } from "@/api/hooks/products";
import { PageLoading, QueryState } from "@/components/admin/query-state";
import { SectionEditor } from "@/components/admin/section-editor";
import { BackLink, Empty, PageTitle } from "@/components/admin/ui";
import { HOME_PAGE, websitePath } from "@/lib/content/pages";
import { sectionLabel } from "@/lib/content/sections";

export default function SectionEditPage() {
  const { id = "" } = useParams();
  // Which page the section belongs to, so Back and Delete return there (/website/:id?page=story).
  const [params] = useSearchParams();
  const page = params.get("page") || HOME_PAGE;
  const backTo = websitePath(page);
  const pages = usePages();
  const pageTitle = page === HOME_PAGE ? "Website" : (pages.data?.find((p) => p.slug === page)?.title ?? "Website");
  const section = useSection(id);
  const needsProducts = section.data?.type === "product_tiles" || section.data?.type === "origin_3d";
  const products = useProducts({ enabled: needsProducts });

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-4 xl:max-w-[1480px]">
      <BackLink to={backTo}>{pageTitle}</BackLink>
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
                backTo={backTo}
                products={(products.data ?? []).map((p) => ({ slug: p.slug, name: p.name, isActive: p.isActive }))}
              />
            </>
          );
        }}
      </QueryState>
    </div>
  );
}
