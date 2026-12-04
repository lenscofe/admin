import { isRouteErrorResponse, useRouteError } from "react-router";
import { Button } from "@/components/ui/button";
import { AdminBrand } from "@/components/brand/glyph";

/** A failed lazy import almost always means a new version was deployed while the tab was open. */
function isChunkLoadError(error: unknown) {
  return (
    error instanceof TypeError &&
    /dynamically imported module|Importing a module script failed|error loading dynamically/i.test(error.message)
  );
}

export default function RouteError() {
  const error = useRouteError();
  const updated = isChunkLoadError(error);
  if (!updated && !isRouteErrorResponse(error)) console.error(error);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-mist px-5 text-graphite">
      <title>Something went wrong · LENS Admin</title>
      <div role="alert" className="flex w-full max-w-[400px] flex-col gap-4 rounded-[28px] bg-white p-8">
        <AdminBrand />
        <h1 className="mt-4 text-[24px] font-bold tracking-[-0.03em]">
          {updated ? "A new version is ready." : "Something went wrong."}
        </h1>
        <p className="text-[15px] text-fog">
          {updated
            ? "The admin was updated. Reload to continue."
            : "Reload the page. If it keeps happening, tell the owner what you were doing."}
        </p>
        <Button variant="dark" size="lg" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    </main>
  );
}
