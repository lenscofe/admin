import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "../client";
import { queryKeys } from "../keys";
import type { AdminProduct, ProductInput } from "../types";

export function useProducts({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.products,
    enabled,
    queryFn: async () => (await unwrap(api.GET("/v1/admin/products"))).products,
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: queryKeys.product(id),
    queryFn: () => unwrap(api.GET("/v1/admin/products/{id}", { params: { path: { id } } })),
  });
}

/** Creates a product when `id` is null, otherwise replaces it. Resolves to the saved product. */
export function useSaveProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: ProductInput }) =>
      id
        ? unwrap(api.PUT("/v1/admin/products/{id}", { params: { path: { id } }, body: input }))
        : unwrap(api.POST("/v1/admin/products", { body: input })),
    onSuccess: (product) => {
      qc.setQueryData(queryKeys.product(product.id), product);
      void qc.invalidateQueries({ queryKey: queryKeys.products });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard }); // low stock
    },
  });
}

/** Shows or hides a product, updating the list immediately and rolling back on failure. */
export function useSetProductActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      unwrap(api.PATCH("/v1/admin/products/{id}/active", { params: { path: { id } }, body: { isActive } })),
    onMutate: async ({ id, isActive }) => {
      await qc.cancelQueries({ queryKey: queryKeys.products });
      const previous = qc.getQueryData<AdminProduct[]>(queryKeys.products);
      qc.setQueryData<AdminProduct[]>(queryKeys.products, (list) =>
        list?.map((p) => (p.id === id ? { ...p, isActive } : p)),
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) qc.setQueryData(queryKeys.products, context.previous);
    },
    onSettled: (_data, _err, { id }) => {
      void qc.invalidateQueries({ queryKey: queryKeys.products });
      void qc.invalidateQueries({ queryKey: queryKeys.product(id) });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}
