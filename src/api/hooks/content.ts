import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "../client";
import { queryKeys } from "../keys";
import type { AdminPage, PageInput, SectionType } from "../types";

/** `page` is "home" or a custom page slug. */
const onPage = (page: string) => ({ params: { query: { page } } });

export function useSections(page: string) {
  return useQuery({
    queryKey: queryKeys.sections(page),
    queryFn: () => unwrap(api.GET("/v1/admin/sections", onPage(page))),
  });
}

export function useSectionTypes() {
  return useQuery({
    queryKey: queryKeys.sectionTypes,
    queryFn: async () => (await unwrap(api.GET("/v1/admin/section-types"))).types,
    staleTime: Infinity,
  });
}

export function useSection(id: string) {
  return useQuery({
    queryKey: queryKeys.section(id),
    queryFn: () => unwrap(api.GET("/v1/admin/sections/{id}", { params: { path: { id } } })),
    // The editor holds its own copy while editing; don't swap content under the user.
    refetchOnWindowFocus: false,
  });
}

/** Section changes also change the pages list (section and pending-change counts). */
function useInvalidateSections() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.sections() }),
      qc.invalidateQueries({ queryKey: queryKeys.pages }),
    ]);
}

export function useAddSection(page: string) {
  const invalidate = useInvalidateSections();
  return useMutation({
    mutationFn: (type: SectionType) => unwrap(api.POST("/v1/admin/sections", { ...onPage(page), body: { type } })),
    onSuccess: () => invalidate(),
  });
}

export function useSaveSection() {
  const qc = useQueryClient();
  const invalidate = useInvalidateSections();
  return useMutation({
    mutationFn: ({ id, content, visible }: { id: string; content: Record<string, unknown>; visible: boolean }) =>
      unwrap(api.PUT("/v1/admin/sections/{id}", { params: { path: { id } }, body: { content, visible } })),
    onSuccess: (_data, { id }) => {
      void invalidate();
      void qc.invalidateQueries({ queryKey: queryKeys.section(id) });
    },
  });
}

export function useDeleteSection() {
  const qc = useQueryClient();
  const invalidate = useInvalidateSections();
  return useMutation({
    mutationFn: (id: string) => unwrap(api.DELETE("/v1/admin/sections/{id}", { params: { path: { id } } })),
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: queryKeys.section(id) });
      void invalidate();
    },
  });
}

export function useSetSectionVisibility() {
  const invalidate = useInvalidateSections();
  return useMutation({
    mutationFn: ({ id, visible }: { id: string; visible: boolean }) =>
      unwrap(api.PATCH("/v1/admin/sections/{id}/visibility", { params: { path: { id } }, body: { visible } })),
    onSettled: () => invalidate(),
  });
}

export function useMoveSection() {
  const invalidate = useInvalidateSections();
  return useMutation({
    mutationFn: ({ id, direction }: { id: string; direction: "up" | "down" }) =>
      unwrap(api.POST("/v1/admin/sections/{id}/move", { params: { path: { id } }, body: { direction } })),
    onSettled: () => invalidate(),
  });
}

export function usePublish(page: string) {
  const invalidate = useInvalidateSections();
  return useMutation({
    mutationFn: () => unwrap(api.POST("/v1/admin/publish", onPage(page))),
    // A custom page goes live on its first publish, so the pages list changes too.
    onSettled: () => invalidate(),
  });
}

export function useDiscard(page: string) {
  const qc = useQueryClient();
  const invalidate = useInvalidateSections();
  return useMutation({
    mutationFn: () => unwrap(api.POST("/v1/admin/discard", onPage(page))),
    onSettled: () => {
      void invalidate();
      // Drafts were restored from the live version.
      qc.removeQueries({ queryKey: ["section"] });
    },
  });
}

/* Custom pages ---------------------------------------------------------------------------- */

/** Custom pages, in menu order. The homepage is not listed. */
export function usePages() {
  return useQuery({
    queryKey: queryKeys.pages,
    queryFn: async () => (await unwrap(api.GET("/v1/admin/pages"))).pages,
  });
}

function usePutPageInCache() {
  const qc = useQueryClient();
  return (page: AdminPage) => {
    qc.setQueryData<AdminPage[]>(queryKeys.pages, (list) =>
      list?.some((p) => p.slug === page.slug)
        ? list.map((p) => (p.slug === page.slug ? page : p))
        : [...(list ?? []), page],
    );
    void qc.invalidateQueries({ queryKey: queryKeys.pages });
  };
}

/** Creates an unpublished page with a starter hero section. */
export function useCreatePage() {
  const putInCache = usePutPageInCache();
  return useMutation({
    mutationFn: (body: { slug: string; title: string }) => unwrap(api.POST("/v1/admin/pages", { body })),
    // In the cache right away, so the Website screen can switch to it without a "not found" flash.
    onSuccess: (page) => putInCache(page),
  });
}

/** Saves a page's title, description and menu settings. Live immediately. */
export function useSavePage() {
  const putInCache = usePutPageInCache();
  return useMutation({
    mutationFn: ({ slug, input }: { slug: string; input: PageInput }) =>
      unwrap(api.PUT("/v1/admin/pages/{slug}", { params: { path: { slug } }, body: input })),
    onSuccess: (page) => putInCache(page),
  });
}

/** Deletes a page and its sections. Removed from the website immediately. */
export function useDeletePage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) => unwrap(api.DELETE("/v1/admin/pages/{slug}", { params: { path: { slug } } })),
    onSuccess: (_data, slug) => {
      // The screen still shows this page until it navigates away, so its sections stay cached
      // (removing them now would refetch a page that no longer exists).
      qc.setQueryData<AdminPage[]>(queryKeys.pages, (list) => list?.filter((p) => p.slug !== slug));
      void qc.invalidateQueries({ queryKey: queryKeys.pages });
    },
  });
}
