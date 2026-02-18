import { BuilderSigner, type BuilderApiKeyCreds } from "@polymarket/builder-signing-sdk";
import { storage } from "./storage";

function resolveBuilderCreds(): BuilderApiKeyCreds {
  let secret = process.env.POLYMARKET_BUILDER_SECRET || "";
  let passphrase = process.env.POLYMARKET_BUILDER_PASSPHRASE || "";
  if (secret && passphrase && !secret.endsWith("=") && passphrase.endsWith("=")) {
    [secret, passphrase] = [passphrase, secret];
  }
  return {
    key: process.env.POLYMARKET_BUILDER_API_KEY || "",
    secret,
    passphrase,
  };
}

const BUILDER_CREDENTIALS: BuilderApiKeyCreds = resolveBuilderCreds();

let builderSigner: BuilderSigner | null = null;

function getBuilderSigner(): BuilderSigner {
  if (!builderSigner) {
    builderSigner = new BuilderSigner(BUILDER_CREDENTIALS);
  }
  return builderSigner;
}

export function validateBuilderEnv(): boolean {
  return !!(
    BUILDER_CREDENTIALS.key &&
    BUILDER_CREDENTIALS.secret &&
    BUILDER_CREDENTIALS.passphrase &&
    process.env.POLYGON_RPC_URL
  );
}

export function createBuilderHeaders(method: string, path: string, body?: any, timestamp?: number) {
  if (!BUILDER_CREDENTIALS.key || !BUILDER_CREDENTIALS.secret || !BUILDER_CREDENTIALS.passphrase) {
    throw new Error("Builder credentials not configured");
  }

  const signer = getBuilderSigner();

  let bodyStr: string | undefined;
  if (body !== undefined && body !== null) {
    bodyStr = typeof body === "string" ? body : JSON.stringify(body);
  }

  const headers = signer.createBuilderHeaderPayload(method, path, bodyStr, timestamp);
  return headers;
}

export async function getAccountStatus(userId: string, walletAddress?: string) {
  let account = await storage.getPolymarketAccount(userId);
  if (!account && walletAddress) {
    account = await storage.getPolymarketAccountByEoa(walletAddress);
    if (account) {
      await storage.upsertPolymarketAccount({
        userId,
        eoaAddress: account.eoaAddress!,
        safeAddress: account.safeAddress,
        apiKey: account.apiKey,
        apiSecret: account.apiSecret,
        apiPassphrase: account.apiPassphrase,
        approvalsComplete: account.approvalsComplete,
      });
      account = await storage.getPolymarketAccount(userId);
    }
  }
  if (!account) {
    return {
      status: "not_started",
      safeDeployed: false,
      credentialsSet: false,
      approvalsComplete: false,
      safeAddress: null,
      eoaAddress: null,
    };
  }

  const hasCredentials = !!account.apiKey;
  const hasApprovals = !!account.approvalsComplete;

  let status: string;
  if (hasCredentials && hasApprovals) {
    status = "ready";
  } else if (hasCredentials && !hasApprovals) {
    status = "needs_approvals";
  } else if (account.safeAddress) {
    status = "needs_credentials";
  } else {
    status = "needs_safe";
  }

  return {
    status,
    safeDeployed: !!account.safeAddress,
    credentialsSet: !!account.apiKey,
    approvalsComplete: account.approvalsComplete,
    safeAddress: account.safeAddress,
    eoaAddress: account.eoaAddress || null,
  };
}

export async function saveSafeAddress(userId: string, eoaAddress: string, safeAddress: string) {
  return storage.upsertPolymarketAccount({
    userId,
    eoaAddress,
    safeAddress,
    approvalsComplete: false,
  });
}

export async function saveApiCredentials(userId: string, apiKey: string, apiSecret: string, apiPassphrase: string) {
  return storage.updatePolymarketAccount(userId, {
    apiKey,
    apiSecret,
    apiPassphrase,
  });
}

export async function markApprovalsComplete(userId: string) {
  return storage.updatePolymarketAccount(userId, { approvalsComplete: true });
}

export async function getStoredCredentials(userId: string) {
  const account = await storage.getPolymarketAccount(userId);
  if (!account?.apiKey || !account?.apiSecret || !account?.apiPassphrase) {
    return null;
  }
  return {
    key: account.apiKey,
    secret: account.apiSecret,
    passphrase: account.apiPassphrase,
  };
}

const CLOB_HOST = "https://clob.polymarket.com";
const POLYGON_CHAIN_ID = 137;

async function getServerClobClient(userId: string) {
  const account = await storage.getPolymarketAccount(userId);
  if (!account?.apiKey || !account?.apiSecret || !account?.apiPassphrase) {
    throw new Error("Trading setup incomplete: API credentials not derived. Please complete the API Access setup step.");
  }
  if (!account.eoaAddress) {
    throw new Error("Trading setup incomplete: No wallet address found.");
  }

  const creds = { key: account.apiKey, secret: account.apiSecret, passphrase: account.apiPassphrase };

  const { ClobClient } = await import("@polymarket/clob-client");

  const builderConfig = validateBuilderEnv()
    ? { key: BUILDER_CREDENTIALS.key, secret: BUILDER_CREDENTIALS.secret, passphrase: BUILDER_CREDENTIALS.passphrase }
    : undefined;

  const addressSigner = { getAddress: async () => account.eoaAddress } as any;

  return new ClobClient(
    CLOB_HOST,
    POLYGON_CHAIN_ID,
    addressSigner,
    creds,
    2,
    account.safeAddress || undefined,
    undefined,
    undefined,
    builderConfig,
  );
}

export async function postOrderForUser(userId: string, signedOrder: any, orderType?: string) {
  const client = await getServerClobClient(userId);
  const { OrderType } = await import("@polymarket/clob-client");
  const type = orderType === "FOK" ? OrderType.FOK : OrderType.GTC;
  return client.postOrder(signedOrder, type);
}

export async function getOpenOrdersForUser(userId: string) {
  const client = await getServerClobClient(userId);
  const orders = await client.getOpenOrders();
  return Array.isArray(orders) ? orders : [];
}

export async function getTradesForUser(userId: string) {
  const client = await getServerClobClient(userId);
  const trades = await client.getTrades();
  return Array.isArray(trades) ? trades : [];
}

export async function cancelOrderForUser(userId: string, orderId: string) {
  const client = await getServerClobClient(userId);
  return client.cancelOrder({ orderID: orderId });
}

export async function cancelAllOrdersForUser(userId: string) {
  const client = await getServerClobClient(userId);
  return client.cancelAll();
}
