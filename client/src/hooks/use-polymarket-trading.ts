import { useState, useEffect, useCallback, useRef } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authedFetch } from "@/lib/authed-fetch";

export interface TradingSession {
  safeAddress: string;
  apiCredentials: { key: string; secret: string; passphrase: string };
  approvalsComplete: boolean;
}

export type SetupStep = "connect" | "deploy" | "credentials" | "approve" | "ready";

export interface OpenOrder {
  id: string;
  market: string;
  asset_id: string;
  side: string;
  price: string;
  original_size: string;
  size_matched: string;
  status: string;
  created_at: number;
  outcome?: string;
  title?: string;
}

export interface TradeRecord {
  id: string;
  market: string;
  asset_id: string;
  side: string;
  price: string;
  size: string;
  status: string;
  match_time: number;
  outcome?: string;
  title?: string;
}

const RELAYER_URL = "/api/polymarket/relay";
const CLOB_API_URL = "/api/polymarket/clob";
const POLYGON_CHAIN_ID = 137;

export function usePolymarketTrading() {
  const { authenticated, user } = usePrivy();
  const { wallets, ready: walletsReady } = useWallets();
  const queryClient = useQueryClient();

  const [setupStep, setSetupStep] = useState<SetupStep>("connect");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wallet = wallets.find((w) => w.address === user?.wallet?.address);
  const eoaAddress = authenticated && wallet ? wallet.address : undefined;
  const privyId = user?.id;

  const { data: config } = useQuery({
    queryKey: ["/api/polymarket/config"],
    queryFn: async () => {
      const res = await fetch("/api/polymarket/config");
      return res.json();
    },
  });

  const { data: accountStatus, refetch: refetchStatus } = useQuery({
    queryKey: ["/api/polymarket/account-status", privyId],
    queryFn: async () => {
      if (!privyId) return null;
      const res = await authedFetch("/api/polymarket/account-status");
      if (!res.ok) return null;
      return res.json();
    },
    enabled: authenticated && !!privyId,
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
    } else if (accountStatus.safeDeployed) {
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

  const getClobClient = useCallback(async () => {
    if (!accountStatus?.safeAddress) throw new Error("Trading wallet not set up");
    const credsRes = await authedFetch("/api/polymarket/credentials");
    const credsData = await credsRes.json();
    if (!credsData.hasCredentials) throw new Error("No trading credentials");

    const signer = await getEthersSigner();
    const { ClobClient } = await import("@polymarket/clob-client");

    return new ClobClient(
      CLOB_API_URL,
      POLYGON_CHAIN_ID,
      signer,
      { key: credsData.key, secret: credsData.secret, passphrase: credsData.passphrase },
      2,
      accountStatus.safeAddress,
    );
  }, [accountStatus, getEthersSigner, privyId]);

  const deploySafe = useCallback(async () => {
    if (!eoaAddress) throw new Error("No wallet");
    setLoading(true);
    setError(null);
    try {
      const signer = await getEthersSigner();
      const relayMod = await import("@polymarket/builder-relayer-client");
      const { RelayClient } = relayMod;

      const relayClient = new RelayClient(
        RELAYER_URL,
        POLYGON_CHAIN_ID,
        signer,
      );

      let safeAddr: string | undefined;

      try {
        const deriveMod = await import("@polymarket/builder-relayer-client/dist/builder/derive");
        const configMod = await import("@polymarket/builder-relayer-client/dist/config");
        const contractConfig = configMod.getContractConfig(POLYGON_CHAIN_ID);
        const derivedSafe = deriveMod.deriveSafe(eoaAddress, contractConfig.SafeContracts.SafeFactory);
        const isDeployed = await relayClient.getDeployed(derivedSafe);
        if (isDeployed) {
          safeAddr = derivedSafe;
        }
      } catch {}

      if (!safeAddr) {
        const response = await relayClient.deploy();
        const result = await response.wait();
        if (!result?.proxyAddress) {
          throw new Error("Safe deployment failed");
        }
        safeAddr = result.proxyAddress;
      }

      await authedFetch("/api/polymarket/save-safe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eoaAddress, safeAddress: safeAddr }),
      });

      await refetchStatus();
      setSetupStep("credentials");
      return safeAddr;
    } catch (err: any) {
      const msg = (err.message || "").toLowerCase();
      if (msg.includes("already deployed") || msg.includes("already exists")) {
        try {
          const relayMod = await import("@polymarket/builder-relayer-client");
          const deriveMod = await import("@polymarket/builder-relayer-client/dist/builder/derive");
          const configMod = await import("@polymarket/builder-relayer-client/dist/config");
          const contractConfig = configMod.getContractConfig(POLYGON_CHAIN_ID);
          const derivedSafe = deriveMod.deriveSafe(eoaAddress, contractConfig.SafeContracts.SafeFactory);
          await authedFetch("/api/polymarket/save-safe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ eoaAddress, safeAddress: derivedSafe }),
          });
          await refetchStatus();
          setSetupStep("credentials");
          return derivedSafe;
        } catch {}
      }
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

      const tempClient = new ClobClient(
        CLOB_API_URL,
        POLYGON_CHAIN_ID,
        signer,
        undefined,
        2,
        accountStatus.safeAddress,
      );

      const creds = await tempClient.createOrDeriveApiKey();

      if (!creds?.key || !creds?.secret || !creds?.passphrase) {
        throw new Error("Failed to derive API credentials from Polymarket. Please try again.");
      }

      await authedFetch("/api/polymarket/save-credentials", {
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
      const { encodeFunctionData, maxUint256 } = await import("viem");

      const relayClient = new RelayClient(
        RELAYER_URL,
        POLYGON_CHAIN_ID,
        signer,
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

      await authedFetch("/api/polymarket/mark-approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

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
    orderType?: "GTC" | "FOK" | "GTD";
    negRisk?: boolean;
  }) => {
    setLoading(true);
    setError(null);
    try {
      const clobClient = await getClobClient();
      const { Side, OrderType } = await import("@polymarket/clob-client");

      const side = params.side === "BUY" ? Side.BUY : Side.SELL;
      const negRisk = params.negRisk ?? false;
      const tickSize = "0.01";

      console.log("[placeOrder] Creating order:", {
        tokenID: params.tokenId,
        price: params.price,
        size: params.size,
        side: params.side,
        negRisk,
        tickSize,
      });

      const signedOrder = await clobClient.createOrder(
        {
          tokenID: params.tokenId,
          price: params.price,
          size: params.size,
          side,
        },
        { tickSize, negRisk },
      );

      console.log("[placeOrder] Signed order created:", JSON.stringify(signedOrder).slice(0, 500));

      const orderType = params.orderType === "FOK" ? OrderType.FOK : OrderType.GTC;
      const result = await clobClient.postOrder(signedOrder, orderType);

      console.log("[placeOrder] postOrder result:", JSON.stringify(result));

      if (result && typeof result === "object") {
        const r = result as any;
        const errorField = r.error || r.errorMsg || r.error_msg || r.message;
        const status = r.status;
        if (errorField && typeof errorField === "string") {
          if (errorField.toLowerCase().includes("restricted") || errorField.toLowerCase().includes("geoblock")) {
            throw new Error("Trading is restricted from this region by Polymarket. Try using a VPN or trading directly on polymarket.com");
          }
          throw new Error(`Order failed: ${errorField}`);
        }
        if (status === "REJECTED" || status === "rejected") {
          throw new Error(`Order rejected: ${errorField || status || "Unknown reason"}`);
        }
      }

      queryClient.invalidateQueries({ queryKey: ["polymarket-orders"] });
      return result;
    } catch (err: any) {
      const msg = err.message || "Failed to place order";
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, [getClobClient, queryClient]);

  const fetchOpenOrders = useCallback(async (): Promise<any[]> => {
    try {
      const clobClient = await getClobClient();
      const orders = await clobClient.getOpenOrders();
      return Array.isArray(orders) ? orders : [];
    } catch (err: any) {
      console.error("[orders] Failed to fetch open orders:", err.message);
      return [];
    }
  }, [getClobClient]);

  const fetchTrades = useCallback(async (): Promise<any[]> => {
    try {
      const clobClient = await getClobClient();
      const trades = await clobClient.getTrades();
      return Array.isArray(trades) ? trades : [];
    } catch (err: any) {
      console.error("[orders] Failed to fetch trades:", err.message);
      return [];
    }
  }, [getClobClient]);

  const cancelOrder = useCallback(async (orderId: string) => {
    setLoading(true);
    setError(null);
    try {
      const clobClient = await getClobClient();
      await clobClient.cancelOrder({ orderID: orderId });
      queryClient.invalidateQueries({ queryKey: ["polymarket-orders"] });
    } catch (err: any) {
      const msg = err.message || "Failed to cancel order";
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, [getClobClient, queryClient]);

  const cancelAllOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const clobClient = await getClobClient();
      await clobClient.cancelAll();
      queryClient.invalidateQueries({ queryKey: ["polymarket-orders"] });
    } catch (err: any) {
      const msg = err.message || "Failed to cancel orders";
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, [getClobClient, queryClient]);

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
    fetchOpenOrders,
    fetchTrades,
    cancelOrder,
    cancelAllOrders,
    clearError: () => setError(null),
  };
}
