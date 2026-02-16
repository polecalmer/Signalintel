import { usePrivy } from "@privy-io/react-auth";
import { useCallback } from "react";

export function useAuth() {
  const { ready, authenticated, user, logout: privyLogout } = usePrivy();

  const logout = useCallback(() => {
    localStorage.removeItem("bespoke-fpl-team-id");
    privyLogout();
  }, [privyLogout]);

  const displayName = user?.email?.address
    || user?.wallet?.address?.slice(0, 6) + "..." + user?.wallet?.address?.slice(-4)
    || "User";

  const walletAddress = user?.wallet?.address || null;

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
