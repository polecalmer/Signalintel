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
