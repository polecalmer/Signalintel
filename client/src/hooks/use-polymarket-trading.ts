import { useState, useEffect, useCallback, useMemo } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export interface TradingSession {
  safeAddress: string;
  apiCredentials: { key: string; secret: string; passphrase: string };
  approvalsComplete: boolean;
}

export type SetupStep = "connect" | "deploy" | "credentials" | "approve" | "ready";

export function usePolymarketTrading() {
  const { authenticated, user } = usePrivy();
  const { wallets, ready: walletsReady } = useWallets();
  const queryClient = useQueryClient();

  const [setupStep, setSetupStep] = useState<SetupStep>("connect");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wallet = wallets.find((w) => w.address === user?.wallet?.address);
  const eoaAddress = authenticated && wallet ? wallet.address : undefined;

  const { data: config } = useQuery({
    queryKey: ["/api/polymarket/config"],
    queryFn: async () => {
      const res = await fetch("/api/polymarket/config");
      return res.json();
    },
  });

  const { data: accountStatus, refetch: refetchStatus } = useQuery({
    queryKey: ["/api/polymarket/account-status"],
    queryFn: async () => {
      const res = await fetch("/api/polymarket/account-status");
      if (!res.ok) return null;
      return res.json();
    },
    enabled: authenticated,
  });

  useEffect(() => {
    if (!authenticated || !walletsReady) {
      setSetupStep("connect");
      return;
    }
    if (!accountStatus) {
      setSetupStep("deploy");
      return;
    }
    if (accountStatus.status === "ready") {
      setSetupStep("ready");
    } else if (accountStatus.status === "needs_approvals") {
      setSetupStep("approve");
    } else if (accountStatus.status === "needs_credentials") {
      setSetupStep("credentials");
    } else {
      setSetupStep("deploy");
    }
  }, [authenticated, walletsReady, accountStatus]);

  const getEthersSigner = useCallback(async () => {
    if (!wallet) throw new Error("No wallet connected");
    const provider = await wallet.getEthereumProvider();
    const { providers } = await import("ethers");
    const ethersProvider = new providers.Web3Provider(provider as any);
    return ethersProvider.getSigner();
  }, [wallet]);

  const deploySafe = useCallback(async () => {
    if (!eoaAddress) throw new Error("No wallet");
    setLoading(true);
    setError(null);
    try {
      const signer = await getEthersSigner();
      const { RelayClient } = await import("@polymarket/builder-relayer-client");
      const { BuilderConfig } = await import("@polymarket/builder-signing-sdk");
      const builderConfig = new BuilderConfig({
        remoteBuilderConfig: {
          url: `${window.location.origin}/api/polymarket/sign`,
        },
      });
      const relayClient = new RelayClient(
        `${window.location.origin}/api/polymarket/relay`,
        137,
        signer,
        builderConfig,
      );

      const response = await relayClient.deploy();
      const result = await response.wait();

      if (!result?.proxyAddress) {
        throw new Error("Safe deployment failed");
      }

      await fetch("/api/polymarket/save-safe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eoaAddress, safeAddress: result.proxyAddress }),
      });

      await refetchStatus();
      setSetupStep("credentials");
      return result.proxyAddress;
    } catch (err: any) {
      setError(err.message || "Failed to deploy Safe");
    } finally {
      setLoading(false);
    }
  }, [eoaAddress, getEthersSigner, refetchStatus]);

  const deriveCredentials = useCallback(async () => {
    if (!accountStatus?.safeAddress) {
      setError("Safe not deployed yet");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const signer = await getEthersSigner();
      const { ClobClient } = await import("@polymarket/clob-client");
      const { BuilderConfig } = await import("@polymarket/builder-signing-sdk");

      const builderConfig = new BuilderConfig({
        remoteBuilderConfig: {
          url: `${window.location.origin}/api/polymarket/sign`,
        },
      });

      const tempClient = new ClobClient(
        `${window.location.origin}/api/polymarket/clob`,
        137,
        signer,
        undefined,
        2,
        accountStatus.safeAddress,
        undefined,
        undefined,
        builderConfig,
      );

      const creds = await tempClient.createOrDeriveApiKey();

      await fetch("/api/polymarket/save-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: creds.key,
          apiSecret: creds.secret,
          apiPassphrase: creds.passphrase,
        }),
      });

      await refetchStatus();
      setSetupStep("approve");
      return creds;
    } catch (err: any) {
      setError(err.message || "Failed to derive credentials");
    } finally {
      setLoading(false);
    }
  }, [accountStatus, getEthersSigner, refetchStatus]);

  const setApprovals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const signer = await getEthersSigner();
      const { RelayClient } = await import("@polymarket/builder-relayer-client");
      const { BuilderConfig } = await import("@polymarket/builder-signing-sdk");
      const { encodeFunctionData, maxUint256 } = await import("viem");

      const builderConfig = new BuilderConfig({
        remoteBuilderConfig: {
          url: `${window.location.origin}/api/polymarket/sign`,
        },
      });
      const relayClient = new RelayClient(
        `${window.location.origin}/api/polymarket/relay`,
        137,
        signer,
        builderConfig,
      );

      const USDC = "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174";
      const CTF = "0x4d97dcd97ec945f40cf65f87097ace5ea0476045";
      const CTF_EXCHANGE = "0x4bFb41d5B3570DeFd03C39a9A4D8dE6Bd8B8982E";
      const NEG_RISK = "0xC5d563A36AE78145C45a50134d48A1215220f80a";
      const NEG_RISK_ADAPTER = "0xd91E80cF2E7be2e162c6513ceD06f1dD0dA35296";

      const erc20Abi = [{
        name: "approve", type: "function",
        inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }],
        outputs: [{ type: "bool" }],
      }] as const;

      const ctfAbi = [{
        name: "setApprovalForAll", type: "function",
        inputs: [{ name: "operator", type: "address" }, { name: "approved", type: "bool" }],
        outputs: [],
      }] as const;

      const txns = [
        {
          to: USDC,
          data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [CTF as `0x${string}`, maxUint256] }),
          value: "0",
        },
        {
          to: CTF,
          data: encodeFunctionData({ abi: ctfAbi, functionName: "setApprovalForAll", args: [CTF_EXCHANGE as `0x${string}`, true] }),
          value: "0",
        },
        {
          to: CTF,
          data: encodeFunctionData({ abi: ctfAbi, functionName: "setApprovalForAll", args: [NEG_RISK as `0x${string}`, true] }),
          value: "0",
        },
        {
          to: CTF,
          data: encodeFunctionData({ abi: ctfAbi, functionName: "setApprovalForAll", args: [NEG_RISK_ADAPTER as `0x${string}`, true] }),
          value: "0",
        },
      ];

      const response = await relayClient.execute(txns, "Token approvals");
      await response.wait();

      await fetch("/api/polymarket/mark-approvals", { method: "POST" });

      await refetchStatus();
      setSetupStep("ready");
    } catch (err: any) {
      setError(err.message || "Failed to set approvals");
    } finally {
      setLoading(false);
    }
  }, [getEthersSigner, refetchStatus]);

  const placeOrder = useCallback(async (params: {
    tokenId: string;
    side: "BUY" | "SELL";
    price: number;
    size: number;
  }) => {
    setLoading(true);
    setError(null);
    try {
      if (!accountStatus?.safeAddress) throw new Error("Trading wallet not set up");

      const credsRes = await fetch("/api/polymarket/credentials");
      const credsData = await credsRes.json();
      if (!credsData.hasCredentials) throw new Error("No trading credentials");

      const signer = await getEthersSigner();
      const { ClobClient, Side, OrderType } = await import("@polymarket/clob-client");
      const { BuilderConfig } = await import("@polymarket/builder-signing-sdk");

      const builderConfig = new BuilderConfig({
        remoteBuilderConfig: {
          url: `${window.location.origin}/api/polymarket/sign`,
        },
      });

      const clobClient = new ClobClient(
        `${window.location.origin}/api/polymarket/clob`,
        137,
        signer,
        { key: credsData.key, secret: credsData.secret, passphrase: credsData.passphrase },
        2,
        accountStatus.safeAddress,
        undefined,
        undefined,
        builderConfig,
      );

      const side = params.side === "BUY" ? Side.BUY : Side.SELL;

      const signedOrder = await clobClient.createOrder({
        tokenID: params.tokenId,
        price: params.price,
        size: params.size,
        side,
      });

      const result = await clobClient.postOrder(signedOrder, OrderType.GTC);
      return result;
    } catch (err: any) {
      setError(err.message || "Failed to place order");
    } finally {
      setLoading(false);
    }
  }, [getEthersSigner, accountStatus]);

  return {
    setupStep,
    loading,
    error,
    eoaAddress,
    safeAddress: accountStatus?.safeAddress || null,
    isReady: setupStep === "ready",
    isEnabled: config?.enabled ?? false,
    deploySafe,
    deriveCredentials,
    setApprovals,
    placeOrder,
    clearError: () => setError(null),
  };
}
