import { useApiQuery } from "@/hooks/useApiQuery";
import { Invoice } from "@/types/domain";

type InvoicesResponse = { invoices: Invoice[] };

export function useInvoices(clientId?: string) {
  const queryString = clientId ? `?clientId=${encodeURIComponent(clientId)}` : "";
  const query = useApiQuery<InvoicesResponse>(["invoices", clientId ?? "all"], `/api/invoices${queryString}`);

  return {
    invoices: query.data?.invoices ?? [],
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch
  };
}
