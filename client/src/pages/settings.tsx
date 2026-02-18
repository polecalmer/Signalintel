import React, { useState, useEffect } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { useAuth } from "@/hooks/use-auth";
import { usePrivy } from "@privy-io/react-auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  User,
  AtSign,
  Wallet,
  Edit3,
  Check,
  X,
  ExternalLink,
  Shield,
  Loader2,
  Copy,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface UserSettings {
  id: string;
  email: string | null;
  walletAddress: string | null;
  teamId: number | null;
  username: string | null;
  twitterHandle: string | null;
  usernameChangesLeft: number;
  isPremium: boolean;
  promptCount: number;
  createdAt: string;
}

function truncateAddress(addr: string) {
  return addr.slice(0, 6) + "..." + addr.slice(-4);
}

function SettingsCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl p-5 sm:p-6 ${className}`}
      style={{
        background:
          "linear-gradient(145deg, rgba(255,255,255,0.04), rgba(255,255,255,0.01))",
      }}
    >
      {children}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10px] uppercase tracking-widest text-white/30 font-medium">
      {children}
    </span>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const { user: privyUser } = usePrivy();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const privyId = privyUser?.id || "";

  const { data: settings, isLoading } = useQuery<UserSettings>({
    queryKey: ["/api/user/settings", privyId],
    queryFn: async () => {
      const { authedFetch } = await import("@/lib/authed-fetch");
      const res = await authedFetch("/api/user/settings");
      if (!res.ok) throw new Error("Failed to fetch settings");
      return res.json();
    },
    enabled: !!privyId,
  });

  const [editingUsername, setEditingUsername] = useState(false);
  const [usernameValue, setUsernameValue] = useState("");
  const [editingTwitter, setEditingTwitter] = useState(false);
  const [twitterValue, setTwitterValue] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (settings?.username) setUsernameValue(settings.username);
    if (settings?.twitterHandle) setTwitterValue(settings.twitterHandle);
  }, [settings]);

  const usernameMutation = useMutation({
    mutationFn: async (username: string) => {
      const res = await apiRequest("POST", "/api/user/username", {
        username,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/settings"] });
      setEditingUsername(false);
      toast({ title: "Username updated" });
      window.dispatchEvent(new Event("username-updated"));
    },
    onError: (err: Error) => {
      toast({
        title: "Failed to update username",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const twitterMutation = useMutation({
    mutationFn: async (twitterHandle: string | null) => {
      const res = await apiRequest("POST", "/api/user/twitter", {
        twitterHandle,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/settings"] });
      setEditingTwitter(false);
      toast({ title: "Twitter handle updated" });
    },
    onError: (err: Error) => {
      toast({
        title: "Failed to update Twitter handle",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const copyAddress = () => {
    if (settings?.walletAddress) {
      navigator.clipboard.writeText(settings.walletAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (isLoading) {
    return (
      <TerminalLayout>
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-white/30" />
        </div>
      </TerminalLayout>
    );
  }

  const walletAddr = settings?.walletAddress || user?.walletAddress;
  const memberSince = settings?.createdAt
    ? new Date(settings.createdAt).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : "—";

  return (
    <TerminalLayout>
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
          <div className="space-y-1">
            <h1
              className="text-xl font-semibold tracking-tight text-foreground"
              data-testid="text-settings-title"
            >
              Settings
            </h1>
            <p className="text-sm text-white/40">
              Manage your profile and account preferences
            </p>
          </div>

          <SettingsCard>
            <div className="space-y-5">
              <SectionLabel>Profile</SectionLabel>

              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0">
                      <User className="w-5 h-5 text-white/50" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] text-white/30 uppercase tracking-wider mb-0.5">
                        Username
                      </div>
                      {editingUsername ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={usernameValue}
                            onChange={(e) => setUsernameValue(e.target.value)}
                            maxLength={30}
                            className="bg-white/[0.04] rounded-lg px-3 py-1.5 text-sm text-foreground outline-none focus:ring-1 focus:ring-white/20 w-48"
                            placeholder="Enter username"
                            autoFocus
                            data-testid="input-username"
                          />
                          <button
                            onClick={() =>
                              usernameMutation.mutate(usernameValue)
                            }
                            disabled={
                              usernameMutation.isPending ||
                              !usernameValue.trim()
                            }
                            className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] transition-colors disabled:opacity-30"
                            data-testid="button-save-username"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingUsername(false);
                              setUsernameValue(settings?.username || "");
                            }}
                            className="p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors"
                            data-testid="button-cancel-username"
                          >
                            <X className="w-3.5 h-3.5 text-white/40" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span
                            className="text-sm text-foreground"
                            data-testid="text-username-display"
                          >
                            {settings?.username || "Not set"}
                          </span>
                          {(settings?.usernameChangesLeft ?? 0) > 0 && (
                            <button
                              onClick={() => setEditingUsername(true)}
                              className="p-1 rounded-lg hover:bg-white/[0.06] transition-colors"
                              data-testid="button-edit-username"
                            >
                              <Edit3 className="w-3 h-3 text-white/30" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  {!editingUsername && (
                    <span className="text-[10px] text-white/20 shrink-0 mt-1">
                      {settings?.usernameChangesLeft ?? 3} change
                      {(settings?.usernameChangesLeft ?? 3) !== 1 ? "s" : ""}{" "}
                      left
                    </span>
                  )}
                </div>

                <div className="h-px bg-white/[0.04]" />

                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0">
                      <AtSign className="w-5 h-5 text-white/50" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] text-white/30 uppercase tracking-wider mb-0.5">
                        Twitter / X
                      </div>
                      {editingTwitter ? (
                        <div className="flex items-center gap-2">
                          <div className="flex items-center bg-white/[0.04] rounded-lg px-3 py-1.5">
                            <span className="text-sm text-white/30">@</span>
                            <input
                              type="text"
                              value={twitterValue}
                              onChange={(e) => setTwitterValue(e.target.value)}
                              maxLength={50}
                              className="bg-transparent text-sm text-foreground outline-none w-40 ml-0.5"
                              placeholder="handle"
                              autoFocus
                              data-testid="input-twitter"
                            />
                          </div>
                          <button
                            onClick={() =>
                              twitterMutation.mutate(
                                twitterValue.trim() || null
                              )
                            }
                            disabled={twitterMutation.isPending}
                            className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] transition-colors disabled:opacity-30"
                            data-testid="button-save-twitter"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingTwitter(false);
                              setTwitterValue(settings?.twitterHandle || "");
                            }}
                            className="p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors"
                            data-testid="button-cancel-twitter"
                          >
                            <X className="w-3.5 h-3.5 text-white/40" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span
                            className="text-sm text-foreground"
                            data-testid="text-twitter-display"
                          >
                            {settings?.twitterHandle
                              ? `@${settings.twitterHandle}`
                              : "Not linked"}
                          </span>
                          <button
                            onClick={() => setEditingTwitter(true)}
                            className="p-1 rounded-lg hover:bg-white/[0.06] transition-colors"
                            data-testid="button-edit-twitter"
                          >
                            <Edit3 className="w-3 h-3 text-white/30" />
                          </button>
                          {settings?.twitterHandle && (
                            <a
                              href={`https://x.com/${settings.twitterHandle}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 rounded-lg hover:bg-white/[0.06] transition-colors"
                              data-testid="link-twitter-profile"
                            >
                              <ExternalLink className="w-3 h-3 text-white/30" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </SettingsCard>

          <SettingsCard>
            <div className="space-y-5">
              <SectionLabel>Wallet</SectionLabel>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0">
                    <Wallet className="w-5 h-5 text-white/50" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] text-white/30 uppercase tracking-wider mb-0.5">
                      Wallet Address
                    </div>
                    <div className="flex items-center gap-2">
                      {walletAddr ? (
                        <>
                          <span
                            className="text-sm text-foreground font-mono"
                            data-testid="text-wallet-address"
                          >
                            {truncateAddress(walletAddr)}
                          </span>
                          <button
                            onClick={copyAddress}
                            className="p-1 rounded-lg hover:bg-white/[0.06] transition-colors"
                            data-testid="button-copy-address"
                          >
                            {copied ? (
                              <CheckCircle2 className="w-3 h-3 text-green-400" />
                            ) : (
                              <Copy className="w-3 h-3 text-white/30" />
                            )}
                          </button>
                        </>
                      ) : (
                        <span className="text-sm text-white/30">
                          No wallet connected
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="h-px bg-white/[0.04]" />

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0">
                    <span className="text-sm font-semibold text-white/50">$</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] text-white/30 uppercase tracking-wider mb-0.5">
                      Balance
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className="text-sm text-foreground font-mono tabular-nums"
                        data-testid="text-wallet-balance"
                      >
                        0.00 USDC
                      </span>
                      <button
                        className="text-[11px] px-3 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.1] text-white/60 hover:text-white/80 transition-all"
                        data-testid="button-load-usdc"
                        onClick={() => {
                          toast({
                            title: "Coming soon",
                            description:
                              "USDC loading will be available in a future update.",
                          });
                        }}
                      >
                        Load USDC
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </SettingsCard>

          <SettingsCard>
            <div className="space-y-5">
              <SectionLabel>Account</SectionLabel>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0">
                      <Shield className="w-5 h-5 text-white/50" />
                    </div>
                    <div>
                      <div className="text-[10px] text-white/30 uppercase tracking-wider mb-0.5">
                        Plan
                      </div>
                      <span
                        className="text-sm text-foreground"
                        data-testid="text-plan-status"
                      >
                        {settings?.isPremium ? "Premium" : "Free"}
                      </span>
                    </div>
                  </div>
                  {!settings?.isPremium && (
                    <button
                      className="text-[11px] px-3 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.1] text-white/60 hover:text-white/80 transition-all"
                      data-testid="button-upgrade"
                      onClick={() => {
                        toast({
                          title: "Coming soon",
                          description:
                            "Premium upgrade will be available in a future update.",
                        });
                      }}
                    >
                      Upgrade
                    </button>
                  )}
                </div>

                <div className="h-px bg-white/[0.04]" />

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0">
                    <AlertCircle className="w-5 h-5 text-white/50" />
                  </div>
                  <div>
                    <div className="text-[10px] text-white/30 uppercase tracking-wider mb-0.5">
                      AI Prompts Used
                    </div>
                    <span
                      className="text-sm text-foreground font-mono tabular-nums"
                      data-testid="text-prompt-count"
                    >
                      {settings?.promptCount ?? 0} / {settings?.isPremium ? "∞" : "5"}
                    </span>
                  </div>
                </div>

                {settings?.email && (
                  <>
                    <div className="h-px bg-white/[0.04]" />
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0">
                        <AtSign className="w-5 h-5 text-white/50" />
                      </div>
                      <div>
                        <div className="text-[10px] text-white/30 uppercase tracking-wider mb-0.5">
                          Email
                        </div>
                        <span
                          className="text-sm text-foreground"
                          data-testid="text-email"
                        >
                          {settings.email}
                        </span>
                      </div>
                    </div>
                  </>
                )}

                <div className="h-px bg-white/[0.04]" />

                <div className="text-[10px] text-white/20 text-right">
                  Member since {memberSince}
                </div>
              </div>
            </div>
          </SettingsCard>
        </div>
      </div>
    </TerminalLayout>
  );
}
