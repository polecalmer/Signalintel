import { importSPKI, jwtVerify } from "jose";
import type { Request, Response, NextFunction } from "express";

const PRIVY_ISSUER = "privy.io";
const privyAppId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
const privyVerificationKey = process.env.PRIVY_VERIFICATION_KEY;

let cachedKey: CryptoKey | null = null;

async function getVerificationKey(): Promise<CryptoKey | null> {
  if (cachedKey) return cachedKey;
  if (!privyVerificationKey) {
    console.error("[privy-auth] PRIVY_VERIFICATION_KEY not set");
    return null;
  }

  try {
    const pemKey = privyVerificationKey.replace(/\\n/g, "\n");
    cachedKey = await importSPKI(pemKey, "ES256");
    return cachedKey;
  } catch (err: any) {
    console.error("[privy-auth] Failed to import verification key:", err.message);
    return null;
  }
}

export interface AuthenticatedRequest extends Request {
  privyUserId?: string;
}

export async function verifyPrivyToken(token: string): Promise<string | null> {
  try {
    if (!privyAppId) {
      console.error("[privy-auth] NEXT_PUBLIC_PRIVY_APP_ID not set");
      return null;
    }

    const key = await getVerificationKey();
    if (!key) return null;

    const { payload } = await jwtVerify(token, key, {
      issuer: PRIVY_ISSUER,
      audience: privyAppId,
    });

    const sub = payload.sub;
    if (!sub || typeof sub !== "string") return null;
    return sub;
  } catch (err: any) {
    console.error("[privy-auth] Token verification failed:", err.message);
    return null;
  }
}

export function requirePrivyAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing authorization token" });
  }

  const token = authHeader.slice(7);
  verifyPrivyToken(token)
    .then((privyUserId) => {
      if (!privyUserId) {
        return res.status(401).json({ error: "Invalid or expired token" });
      }
      req.privyUserId = privyUserId;
      next();
    })
    .catch(() => {
      res.status(401).json({ error: "Authentication failed" });
    });
}
