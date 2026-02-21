import { Expense } from "@/types/domain";

export function calculateClientExpenses(clientId: string, expenses: Expense[]): number {
  return expenses.reduce((total, expense) => {
    if (!expense.clients.includes(clientId)) {
      return total;
    }

    if (expense.splitType === "Full") {
      return total + expense.totalCost;
    }

    if (expense.splitType === "Even Split") {
      const count = expense.clients.length || 1;
      return total + expense.totalCost / count;
    }

    return total;
  }, 0);
}
