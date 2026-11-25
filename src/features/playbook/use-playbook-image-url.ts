import { useQuery } from "@tanstack/react-query";
import { signedPlaybookImageUrl } from "@/lib/supabase/playbook-storage";

/** The temporary link of a strategy picture. A link is made on the fly and kept for most of its hour. */
export function usePlaybookImageUrl(path: string | null): string | undefined {
  return useQuery({
    queryKey: ["playbook-image", path],
    queryFn: () => signedPlaybookImageUrl(path as string),
    enabled: path !== null,
    staleTime: 45 * 60_000,
    retry: 1,
  }).data;
}
