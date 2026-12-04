import { useSettings } from "@/api/hooks/settings";
import { QueryState } from "@/components/admin/query-state";
import { SettingsForm } from "@/components/admin/settings-form";
import { PageHeader, PageTitle } from "@/components/admin/ui";

export default function SettingsPage() {
  const settings = useSettings();
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-5">
      <PageTitle>Shop info</PageTitle>
      <PageHeader title="Shop info" subtitle="Shown on the website and Mini App" />
      <QueryState query={settings}>{(s) => <SettingsForm initial={s} />}</QueryState>
    </div>
  );
}
