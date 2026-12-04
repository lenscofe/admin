import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "../client";
import { queryKeys } from "../keys";
import type { ShopSettings } from "../types";

export function useSettings() {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: () => unwrap(api.GET("/v1/admin/settings")),
    refetchOnWindowFocus: false,
  });
}

export function useSaveSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (settings: ShopSettings) => unwrap(api.PUT("/v1/admin/settings", { body: settings })),
    onSuccess: (saved) => qc.setQueryData(queryKeys.settings, saved),
  });
}
