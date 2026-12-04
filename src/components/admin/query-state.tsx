import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ApiError, errorMessage } from "@/api/errors";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Empty } from "./ui";

export function PageLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-fog">
      <Spinner className="size-6" />
    </div>
  );
}

export function LoadError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 rounded-[18px] bg-white p-10 text-center">
      <p className="text-[17px] font-semibold">Couldn&apos;t load this page</p>
      <p className="max-w-[360px] text-[15px] text-fog">{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="dark" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/**
 * Renders a query's loading, error and not-found states, and `children(data)` once loaded.
 * A 401 renders nothing: the app is already redirecting to sign-in.
 */
export function QueryState<T>({
  query,
  notFound,
  children,
}: {
  query: UseQueryResult<T>;
  notFound?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <PageLoading />;
  if (query.isError) {
    const err = query.error;
    if (err instanceof ApiError && err.isUnauthorized) return null;
    if (err instanceof ApiError && err.isNotFound) return <>{notFound ?? <Empty>This no longer exists.</Empty>}</>;
    return <LoadError error={err} onRetry={() => void query.refetch()} />;
  }
  return <>{children(query.data)}</>;
}
