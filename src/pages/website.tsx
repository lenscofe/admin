import { Link, useSearchParams } from "react-router";
import { usePages, useSections } from "@/api/hooks/content";
import { DeletePageButton, PageSettingsForm, PageStatusCard } from "@/components/admin/page-settings";
import { PageSwitcher } from "@/components/admin/page-switcher";
import { QueryState } from "@/components/admin/query-state";
import { SectionList } from "@/components/admin/section-list";
import { Empty, PageHeader, PageTitle } from "@/components/admin/ui";
import { env } from "@/env";
import { HOME_PAGE, pageStatus } from "@/lib/content/pages";

const viewLink = "flex min-h-11 items-center text-[15px] text-accent-strong";

/** /website shows the homepage; /website?page=story shows the custom page "story". */
export default function WebsitePage() {
  const [params] = useSearchParams();
  const slug = params.get("page") || HOME_PAGE;
  const isHome = slug === HOME_PAGE;
  const pages = usePages();
  const page = isHome ? undefined : pages.data?.find((p) => p.slug === slug);
  // Unknown pages are reported once the list has loaded, instead of asking for their sections.
  const missing = !isHome && pages.isSuccess && !page;
  const sections = useSections(slug);

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-5">
      <PageTitle>{page ? `${page.title} · Website` : "Website"}</PageTitle>
      <PageHeader
        title="Website"
        subtitle={isHome ? "Homepage sections, top to bottom" : "Page sections, top to bottom"}
        actions={
          isHome ? (
            <a href={env.webUrl} target="_blank" rel="noreferrer" className={viewLink}>
              View live site ›
            </a>
          ) : page && pageStatus(page) === "live" ? (
            <a href={`${env.webUrl}/${page.slug}`} target="_blank" rel="noreferrer" className={viewLink}>
              View page ›
            </a>
          ) : undefined
        }
      />
      <PageSwitcher current={slug} pages={pages.data ?? []} />
      <Link
        to="/website/footer"
        className="flex min-h-14 items-center justify-between gap-3 rounded-[18px] bg-white px-4"
      >
        <span>
          <span className="text-[16px] font-semibold">Footer</span>
          <span className="ml-2 text-[13px] text-fog">Headline, button and link columns on every page</span>
        </span>
        <span aria-hidden className="text-xl text-fog">
          ›
        </span>
      </Link>
      {missing ? (
        <Empty>
          This page doesn&apos;t exist. It may have been deleted.{" "}
          <Link to="/website" className="text-accent-strong">
            Back to Home
          </Link>
        </Empty>
      ) : (
        <QueryState query={sections} notFound={<Empty>This page doesn&apos;t exist. It may have been deleted.</Empty>}>
          {(data) => (
            <>
              {page && <PageStatusCard page={page} pendingChanges={data.pendingChanges} />}
              <SectionList key={slug} page={slug} sections={data.sections} pendingChanges={data.pendingChanges} />
              {page && (
                <>
                  {/* Remount per page so the form starts from that page's saved settings. */}
                  <PageSettingsForm key={page.slug} page={page} />
                  <DeletePageButton page={page} />
                </>
              )}
            </>
          )}
        </QueryState>
      )}
    </div>
  );
}
