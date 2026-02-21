import { useApiQuery } from "@/hooks/useApiQuery";
import { ClientDoc } from "@/types/domain";

type DocsResponse = { docs: ClientDoc[] };

export function useDocs() {
  const query = useApiQuery<DocsResponse>(["docs"], "/api/docs");

  return {
    docs: query.data?.docs ?? [],
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch
  };
}
