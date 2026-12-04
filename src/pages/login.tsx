import { useQuery } from "@tanstack/react-query";
import { Navigate, useSearchParams } from "react-router";
import { api, unwrap } from "@/api/client";
import { LoginForm } from "@/components/admin/login-form";
import { PageTitle } from "@/components/admin/ui";
import { AdminBrand } from "@/components/brand/glyph";

/** Only same-app paths are allowed as a post-login destination (no open redirects). */
function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/login") ? value : "/";
}

export default function LoginPage() {
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));

  // Already signed in (e.g. opened /login from a bookmark)? Skip the form.
  const session = useQuery({
    queryKey: ["session-check"],
    queryFn: () => unwrap(api.GET("/v1/admin/me")),
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  if (session.isSuccess) return <Navigate to={next} replace />;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-mist px-5 text-graphite">
      <PageTitle>Staff sign in</PageTitle>
      <div className="w-full max-w-[380px] rounded-[28px] bg-white p-8 shadow-[0_20px_60px_rgba(0,0,0,0.08)]">
        <AdminBrand />
        <h1 className="mt-8 text-[28px] font-bold tracking-[-0.03em]">Sign in.</h1>
        <p className="mt-1 text-[15px] text-fog">Staff only. Ask the owner for an account.</p>
        <LoginForm next={next} />
      </div>
    </main>
  );
}
