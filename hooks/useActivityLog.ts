import { useApiQuery } from "@/hooks/useApiQuery";
import { ActivityLogEntry } from "@/types/domain";

type ActivityLogResponse = { entries: ActivityLogEntry[] };

export function useActivityLog(clientId?: string) {
  const queryString = clientId ? `?clientId=${encodeURIComponent(clientId)}` : "";
  const query = useApiQuery<ActivityLogResponse>(
    ["activity-log", clientId ?? "all"],
    `/api/activity-log${queryString}`
  );

  return {
    entries: query.data?.entries ?? [],
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch
  };
}
