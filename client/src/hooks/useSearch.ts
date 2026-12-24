import { useQuery } from "@tanstack/react-query";
import { searchService } from "@/services/search.service";

export const useSearch = (query: string) =>
  useQuery({
    queryKey: ["search", query],
    queryFn: () => searchService.search(query),
    enabled: query.trim().length >= 2,
    staleTime: 0,
  });
