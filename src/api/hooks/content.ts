import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "../client";
import { queryKeys } from "../keys";
import type { SectionType } from "../types";

export function useSections() {
  return useQuery({
    queryKey: queryKeys.sections,
    queryFn: () => unwrap(api.GET("/v1/admin/sections")),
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

function useInvalidateSections() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: queryKeys.sections });
}

export function useAddSection() {
  const invalidate = useInvalidateSections();
  return useMutation({
    mutationFn: (type: SectionType) => unwrap(api.POST("/v1/admin/sections", { body: { type } })),
    onSuccess: () => invalidate(),
  });
}

export function useSaveSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, content, visible }: { id: string; content: Record<string, unknown>; visible: boolean }) =>
      unwrap(api.PUT("/v1/admin/sections/{id}", { params: { path: { id } }, body: { content, visible } })),
    onSuccess: (_data, { id }) => {
      void qc.invalidateQueries({ queryKey: queryKeys.sections });
      void qc.invalidateQueries({ queryKey: queryKeys.section(id) });
    },
  });
}

export function useDeleteSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unwrap(api.DELETE("/v1/admin/sections/{id}", { params: { path: { id } } })),
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: queryKeys.section(id) });
      void qc.invalidateQueries({ queryKey: queryKeys.sections });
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

export function usePublish() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.POST("/v1/admin/publish")),
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.sections }),
  });
}

export function useDiscard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.POST("/v1/admin/discard")),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.sections });
      // Drafts were restored from the live version.
      qc.removeQueries({ queryKey: ["section"] });
    },
  });
}
