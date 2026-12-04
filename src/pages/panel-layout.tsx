import { useQueryClient } from "@tanstack/react-query";
import { Outlet, useNavigate, useNavigation } from "react-router";
import { ApiError, errorMessage } from "@/api/errors";
import { useDashboard } from "@/api/hooks/orders";
import { useMe, useSignOut } from "@/api/hooks/session";
import { SidebarNav, TabBar, type NavBadges } from "@/components/admin/nav";
import { LoadError } from "@/components/admin/query-state";
import { AdminBrand } from "@/components/brand/glyph";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast-context";

export function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-mist text-fog">
      <Spinner className="size-6" />
    </div>
  );
}

/** Signed-in shell: sidebar on desktop, tab bar on phones. Nothing renders until the session is confirmed. */
export default function PanelLayout() {
  const me = useMe();
  const dashboard = useDashboard();
  const navigation = useNavigation();

  if (me.isPending) return <Splash />;
  if (me.isError) {
    if (me.error instanceof ApiError && me.error.isUnauthorized) return <Splash />; // redirecting to sign-in
    return (
      <div className="flex min-h-dvh items-center justify-center bg-mist p-5 text-graphite">
        <LoadError error={me.error} onRetry={() => void me.refetch()} />
      </div>
    );
  }

  const badges: NavBadges = { "/": dashboard.data?.waiting, "/bulk": dashboard.data?.bulkNew };

  return (
    <div className="min-h-dvh bg-mist text-graphite md:flex">
      {navigation.state === "loading" && (
        <div className="fixed inset-x-0 top-0 z-50 h-0.5 animate-pulse bg-accent" aria-hidden />
      )}
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col gap-1 border-r border-[#E5E5EA] bg-white px-3.5 py-6 md:flex">
        <div className="px-2.5 pb-6">
          <AdminBrand />
        </div>
        <SidebarNav badges={badges} />
        <div className="mt-auto flex flex-col gap-3">
          <p className="rounded-xl bg-mist p-3.5 text-xs leading-relaxed text-fog">
            New orders also arrive in the <b className="text-graphite">LENS Staff</b> Telegram group.
          </p>
          <div className="flex items-center justify-between gap-2 px-2.5 text-[13px]">
            <span className="truncate text-fog" title={me.data.email}>
              {me.data.name}
            </span>
            <SignOutButton />
          </div>
        </div>
      </aside>
      <TabBar badges={badges} />
      <main className="min-w-0 flex-1 px-4 pt-5 pb-28 md:px-10 md:pt-8 md:pb-12">
        <div className="mb-4 flex items-center justify-between md:hidden">
          <AdminBrand />
          <SignOutButton />
        </div>
        <Outlet />
      </main>
    </div>
  );
}

function SignOutButton() {
  const signOut = useSignOut();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  return (
    <button
      type="button"
      disabled={signOut.isPending}
      className="min-h-9 text-[13px] text-accent-strong hover:underline disabled:opacity-50"
      onClick={() =>
        signOut.mutate(undefined, {
          onSuccess: async () => {
            await navigate("/login", { replace: true });
            queryClient.clear();
          },
          onError: (err) => toast.show(errorMessage(err), "error"),
        })
      }
    >
      {signOut.isPending ? "Signing out…" : "Sign out"}
    </button>
  );
}
