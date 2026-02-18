import { usePrivy } from "@privy-io/react-auth";
import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authedFetch } from "@/lib/authed-fetch";

export function useAuth() {
  const { ready, authenticated, user, logout: privyLogout } = usePrivy();
  const queryClient = useQueryClient();
  const [dbUsername, setDbUsername] = useState<string | null>(null);

  useEffect(() => {
    if (!authenticated || !user?.id) {
      setDbUsername(null);
      return;
    }

    authedFetch("/api/user/settings")
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.username) setDbUsername(data.username);
      })
      .catch(() => {});
  }, [authenticated, user?.id]);

  useEffect(() => {
    const handler = () => {
      if (user?.id) {
        authedFetch("/api/user/settings")
          .then(res => res.ok ? res.json() : null)
          .then(data => {
            if (data?.username) setDbUsername(data.username);
          })
          .catch(() => {});
      }
    };
    window.addEventListener("username-updated", handler);
    return () => window.removeEventListener("username-updated", handler);
  }, [user?.id]);

  const logout = useCallback(() => {
    localStorage.removeItem("bespoke-fpl-team-id");
    setDbUsername(null);
    privyLogout();
  }, [privyLogout]);

  const walletAddress = user?.wallet?.address || null;

  const displayName = dbUsername
    || user?.email?.address
    || (walletAddress ? walletAddress.slice(0, 6) + "..." + walletAddress.slice(-4) : null)
    || "User";

  return {
    user: authenticated && user ? {
      id: user.id,
      email: user.email?.address || null,
      firstName: null,
      lastName: null,
      profileImageUrl: null,
      displayName,
      walletAddress,
    } : null,
    isLoading: !ready,
    isAuthenticated: ready && authenticated,
    logout,
    isLoggingOut: false,
  };
}
