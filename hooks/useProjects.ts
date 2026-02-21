import { useApiQuery } from "@/hooks/useApiQuery";
import { Project } from "@/types/domain";

type ProjectsResponse = { projects: Project[] };

export function useProjects() {
  const query = useApiQuery<ProjectsResponse>(["projects"], "/api/projects");

  return {
    projects: query.data?.projects ?? [],
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch
  };
}
