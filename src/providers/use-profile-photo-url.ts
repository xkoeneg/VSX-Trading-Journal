import { useQuery } from "@tanstack/react-query";
import { signedProfilePhotoUrl } from "@/lib/supabase/profile-storage";

const FORTY_FIVE_MIN = 45 * 60_000;

/** Temporary link for the profile photo (null path = no photo). */
export function useProfilePhotoUrl(path: string | null): string | undefined {
  const link = useQuery({
    queryKey: ["profile-photo", path],
    queryFn: () => signedProfilePhotoUrl(path ?? ""),
    enabled: path !== null,
    staleTime: FORTY_FIVE_MIN,
    gcTime: FORTY_FIVE_MIN + 10 * 60_000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
  return link.data;
}
