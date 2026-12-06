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

/**
 * Saves Shop info. The footer is left out on purpose: it has its own screen and save
 * (useSaveFooter), and the API keeps the saved footer, so the two screens never undo each other.
 */
export function useSaveSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (settings: Omit<ShopSettings, "footer">) => unwrap(api.PUT("/v1/admin/settings", { body: settings })),
    onSuccess: (saved) => qc.setQueryData(queryKeys.settings, saved),
  });
}

/** Saves only the website footer; the API keeps every other setting as saved. */
export function useSaveFooter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (footer: ShopSettings["footer"]) => unwrap(api.PUT("/v1/admin/settings/footer", { body: footer })),
    onSuccess: (saved) => qc.setQueryData(queryKeys.settings, saved),
  });
}

/**
 * Whether the API has the design controls and footer settings (a current API always sends `footer`).
 * Each app deploys on its own, so the admin can go live before its API; an older API would silently
 * drop the new controls on save, so the editor hides them until this is true. Undefined while loading.
 */
export function useDesignApi(): boolean | undefined {
  const { data, isError } = useSettings();
  if (isError) return true; // can't tell: don't hide anything (saving reports its own errors)
  return data ? (data as Partial<ShopSettings>).footer !== undefined : undefined;
}
