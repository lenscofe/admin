import { useSettings } from "@/api/hooks/settings";
import { FooterForm } from "@/components/admin/footer-form";
import { QueryState } from "@/components/admin/query-state";
import { BackLink, PageHeader, PageTitle } from "@/components/admin/ui";
import { env } from "@/env";

export default function WebsiteFooterPage() {
  const settings = useSettings();
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-5">
      <PageTitle>Footer · Website</PageTitle>
      <BackLink to="/website">Website</BackLink>
      <PageHeader
        title="Footer"
        subtitle="Bottom of every page. Address, hours, phone and socials come from Shop info."
        actions={
          <a
            href={`${env.webUrl}/#main`}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-11 items-center text-[15px] text-accent-strong"
          >
            View live site ›
          </a>
        }
      />
      <QueryState query={settings}>
        {(s) =>
          // Each app deploys on its own: an older API has no footer settings to edit yet.
          (s as Partial<typeof s>).footer ? (
            <FooterForm initial={s} />
          ) : (
            <p className="rounded-[18px] bg-white px-4 py-3 text-[15px] text-fog">
              The footer can be edited here once the API update is live.
            </p>
          )
        }
      </QueryState>
    </div>
  );
}
