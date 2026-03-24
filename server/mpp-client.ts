import { Mppx, tempo } from "mppx/client";
import { privateKeyToAccount } from "viem/accounts";

const MPP_ANTHROPIC_BASE = "https://anthropic.mpp.tempo.xyz/v1";
const MPP_DEPOSIT = "4.0";

let mppClient: ReturnType<typeof Mppx.create> | null = null;
let mppReady = false;
let initError: string | null = null;

function initMpp() {
  const key = process.env.MPP_SERVER_WALLET_KEY;
  if (!key) {
    initError = "MPP_SERVER_WALLET_KEY not set";
    return null;
  }

  try {
    const account = privateKeyToAccount(key as `0x${string}`);
    const client = Mppx.create({
      methods: [tempo({ account, deposit: MPP_DEPOSIT })],
      polyfill: false,
      onChallenge: async (_challenge, helpers) => {
        return helpers.createCredential();
      },
    });
    console.log(`[mpp] Client initialized — wallet: ${account.address}, deposit: ${MPP_DEPOSIT} USDC.e`);
    mppReady = true;
    return client;
  } catch (e) {
    initError = (e as Error).message;
    console.error(`[mpp] Failed to initialize:`, initError);
    return null;
  }
}

mppClient = initMpp();

export function isMppEnabled(): boolean {
  return mppReady && mppClient !== null;
}

export function getMppFetch(): typeof globalThis.fetch | null {
  if (!mppClient) return null;
  return mppClient.fetch as unknown as typeof globalThis.fetch;
}

export function getMppAnthropicConfig() {
  if (!mppClient) return null;
  return {
    apiKey: "mpp",
    baseURL: MPP_ANTHROPIC_BASE,
    fetch: mppClient.fetch as unknown as typeof globalThis.fetch,
  };
}

export function getMppStatus(): { enabled: boolean; error: string | null } {
  return { enabled: mppReady, error: initError };
}
