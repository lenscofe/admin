import { BackLink, Empty, PageTitle } from "@/components/admin/ui";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-4">
      <PageTitle>Not found</PageTitle>
      <BackLink to="/">Orders</BackLink>
      <Empty>There&apos;s no page here.</Empty>
    </div>
  );
}
