import { useApiQuery } from "@/hooks/useApiQuery";
import { Client } from "@/types/domain";

type ClientsResponse = { clients: Client[] };

export function useClients() {
  const query = useApiQuery<ClientsResponse>(["clients"], "/api/clients");

  return {
    clients: query.data?.clients ?? [],
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch
  };
}
