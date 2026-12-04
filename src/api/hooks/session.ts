import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { signIn, signOut } from "../auth";
import { api, unwrap } from "../client";
import { queryKeys } from "../keys";

export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => unwrap(api.GET("/v1/admin/me")),
    staleTime: 5 * 60_000,
  });
}

export function useSignIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => signIn(email, password),
    onSuccess: () => qc.removeQueries(),
  });
}

export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: signOut,
    onSettled: () => qc.clear(),
  });
}
