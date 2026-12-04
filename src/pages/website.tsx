import { useSections } from "@/api/hooks/content";
import { QueryState } from "@/components/admin/query-state";
import { SectionList } from "@/components/admin/section-list";
import { PageHeader, PageTitle } from "@/components/admin/ui";
import { env } from "@/env";

export default function WebsitePage() {
  const sections = useSections();
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-5">
      <PageTitle>Website</PageTitle>
      <PageHeader
        title="Website"
        subtitle="Homepage sections, top to bottom"
        actions={
          <a
            href={env.webUrl}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-11 items-center text-[15px] text-accent-strong"
          >
            View live site ›
          </a>
        }
      />
      <QueryState query={sections}>
        {(data) => <SectionList sections={data.sections} pendingChanges={data.pendingChanges} />}
      </QueryState>
    </div>
  );
}
