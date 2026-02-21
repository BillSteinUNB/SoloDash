import { useQuery, UseQueryOptions, UseQueryResult } from "@tanstack/react-query";

import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

type QueryKey = readonly unknown[];

export function useApiQuery<TData>(
  queryKey: QueryKey,
  path: string,
  options?: Omit<UseQueryOptions<TData, Error, TData, QueryKey>, "queryKey" | "queryFn">
): UseQueryResult<TData, Error> {
  const { token } = useAuth();

  return useQuery({
    queryKey,
    queryFn: () => apiFetch<TData>(path, { method: "GET" }, token),
    staleTime: 60_000,
    refetchInterval: 15 * 60 * 1000,
    ...options
  });
}
