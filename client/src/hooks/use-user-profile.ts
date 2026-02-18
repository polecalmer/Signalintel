import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usePrivy } from "@privy-io/react-auth";
import { authedFetch } from "@/lib/authed-fetch";

interface UserProfile {
  id: string;
  privyId: string;
  email: string | null;
  walletAddress: string | null;
  teamId: number | null;
  promptCount: number;
  isPremium: boolean;
  firstName: string | null;
  createdAt: string | null;
}

interface PromptStatus {
  canPrompt: boolean;
  promptCount: number;
  remaining: number;
  isPremium: boolean;
  limit: number;
}

export function useUserProfile() {
  const { authenticated, user, ready } = usePrivy();
  const queryClient = useQueryClient();
  const privyId = user?.id;

  const { data: profile, isLoading: profileLoading } = useQuery<UserProfile | null>({
    queryKey: ["user-profile", privyId],
    queryFn: async () => {
      if (!privyId) return null;
      const res = await authedFetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user?.email?.address || null,
          walletAddress: user?.wallet?.address || null,
        }),
      });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: ready && authenticated && !!privyId,
    staleTime: 1000 * 60 * 5,
  });

  const linkTeamMutation = useMutation({
    mutationFn: async (teamId: number) => {
      const res = await authedFetch("/api/user/link-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to link team");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-profile", privyId] });
    },
  });

  const { data: promptStatus } = useQuery<PromptStatus>({
    queryKey: ["prompt-status", privyId],
    queryFn: async () => {
      const res = await authedFetch("/api/user/prompt-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error("Failed to check prompt status");
      return res.json();
    },
    enabled: ready && authenticated && !!privyId,
    staleTime: 1000 * 30,
  });

  const incrementPromptMutation = useMutation({
    mutationFn: async () => {
      const res = await authedFetch("/api/user/prompt-increment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Prompt limit reached");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prompt-status", privyId] });
    },
  });

  return {
    profile,
    profileLoading: !ready || profileLoading,
    teamId: profile?.teamId || null,
    linkTeam: linkTeamMutation.mutateAsync,
    isLinkingTeam: linkTeamMutation.isPending,
    linkTeamError: linkTeamMutation.error?.message || null,
    promptStatus: promptStatus || null,
    canPrompt: promptStatus?.canPrompt ?? true,
    incrementPrompt: incrementPromptMutation.mutateAsync,
    isIncrementingPrompt: incrementPromptMutation.isPending,
  };
}
