import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "../client";
import { LIVE_REFRESH_MS, queryKeys } from "../keys";
import type { BulkStatus, OrderFilter, OrderStatus } from "../types";

export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => unwrap(api.GET("/v1/admin/dashboard")),
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useOrders(filter: OrderFilter) {
  return useQuery({
    queryKey: queryKeys.orders(filter),
    queryFn: async () =>
      (await unwrap(api.GET("/v1/admin/orders", { params: { query: { status: filter, limit: 100 } } }))).orders,
    refetchInterval: LIVE_REFRESH_MS,
    placeholderData: keepPreviousData,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: queryKeys.order(id),
    queryFn: () => unwrap(api.GET("/v1/admin/orders/{id}", { params: { path: { id } } })),
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useChangeOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      unwrap(api.POST("/v1/admin/orders/{id}/status", { params: { path: { id } }, body: { status } })),
    onSettled: (_data, _err, { id, status }) => {
      void qc.invalidateQueries({ queryKey: queryKeys.orders() });
      void qc.invalidateQueries({ queryKey: queryKeys.order(id) });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      // Cancelling returns stock.
      if (status === "cancelled") void qc.invalidateQueries({ queryKey: queryKeys.products });
    },
  });
}

export function useBulkRequests() {
  return useQuery({
    queryKey: queryKeys.bulkRequests,
    queryFn: async () => (await unwrap(api.GET("/v1/admin/bulk-requests"))).requests,
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useSetBulkStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: BulkStatus }) =>
      unwrap(api.PATCH("/v1/admin/bulk-requests/{id}", { params: { path: { id } }, body: { status } })),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.bulkRequests });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}
