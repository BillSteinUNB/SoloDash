import { useApiQuery } from "@/hooks/useApiQuery";
import { Task } from "@/types/domain";

type TasksResponse = { tasks: Task[] };

export function useTasks() {
  const query = useApiQuery<TasksResponse>(["tasks"], "/api/tasks");

  return {
    tasks: query.data?.tasks ?? [],
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch
  };
}
