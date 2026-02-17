import { buildHmacSignature, type BuilderApiKeyCreds } from "@polymarket/builder-signing-sdk";
import { storage } from "./storage";

const BUILDER_CREDENTIALS: BuilderApiKeyCreds = {
  key: process.env.POLYMARKET_BUILDER_API_KEY || "",
  secret: process.env.POLYMARKET_BUILDER_SECRET || "",
  passphrase: process.env.POLYMARKET_BUILDER_PASSPHRASE || "",
};

export function validateBuilderEnv(): boolean {
  return !!(
    BUILDER_CREDENTIALS.key &&
    BUILDER_CREDENTIALS.secret &&
    BUILDER_CREDENTIALS.passphrase &&
    process.env.POLYGON_RPC_URL
  );
}

export function signBuilderRequest(method: string, path: string, body?: string) {
  if (!BUILDER_CREDENTIALS.key || !BUILDER_CREDENTIALS.secret || !BUILDER_CREDENTIALS.passphrase) {
    throw new Error("Builder credentials not configured");
  }

  const sigTimestamp = Math.floor(Date.now() / 1000);

  const signature = buildHmacSignature(
    BUILDER_CREDENTIALS.secret,
    sigTimestamp,
    method,
    path,
    body,
  );

  return {
    POLY_BUILDER_SIGNATURE: signature,
    POLY_BUILDER_TIMESTAMP: `${sigTimestamp}`,
    POLY_BUILDER_API_KEY: BUILDER_CREDENTIALS.key,
    POLY_BUILDER_PASSPHRASE: BUILDER_CREDENTIALS.passphrase,
  };
}

export async function getAccountStatus(userId: string) {
  const account = await storage.getPolymarketAccount(userId);
  if (!account) {
    return {
      status: "not_started",
      safeDeployed: false,
      credentialsSet: false,
      approvalsComplete: false,
      safeAddress: null,
    };
  }

  return {
    status: account.approvalsComplete
      ? "ready"
      : account.apiKey
        ? "needs_approvals"
        : account.safeAddress
          ? "needs_credentials"
          : "needs_safe",
    safeDeployed: !!account.safeAddress,
    credentialsSet: !!account.apiKey,
    approvalsComplete: account.approvalsComplete,
    safeAddress: account.safeAddress,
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
