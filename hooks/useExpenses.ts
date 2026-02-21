import { useApiQuery } from "@/hooks/useApiQuery";
import { Expense } from "@/types/domain";

type ExpensesResponse = { expenses: Expense[] };

export function useExpenses() {
  const query = useApiQuery<ExpensesResponse>(["expenses"], "/api/expenses");

  return {
    expenses: query.data?.expenses ?? [],
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch
  };
}
