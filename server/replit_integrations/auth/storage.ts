import { users, type User, type UpsertUser } from "@shared/models/auth";
import { db } from "../../db";
import { eq, sql } from "drizzle-orm";

export interface IAuthStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByPrivyId(privyId: string): Promise<User | undefined>;
  upsertUserByPrivyId(privyId: string, data: { email?: string | null; walletAddress?: string | null }): Promise<User>;
  linkTeam(privyId: string, teamId: number): Promise<User | undefined>;
  incrementPromptCount(privyId: string): Promise<{ promptCount: number; isPremium: boolean } | undefined>;
  getPromptStatus(privyId: string): Promise<{ promptCount: number; isPremium: boolean } | undefined>;
  isUsernameTaken(username: string, excludePrivyId?: string): Promise<boolean>;
  updateUsername(privyId: string, username: string): Promise<User | undefined>;
  updateTwitterHandle(privyId: string, twitterHandle: string | null): Promise<User | undefined>;
}

class AuthStorage implements IAuthStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByPrivyId(privyId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.privyId, privyId));
    return user;
  }

  async upsertUserByPrivyId(privyId: string, data: { email?: string | null; walletAddress?: string | null }): Promise<User> {
    const existing = await this.getUserByPrivyId(privyId);
    if (existing) {
      const [updated] = await db
        .update(users)
        .set({
          email: data.email || existing.email,
          walletAddress: data.walletAddress || existing.walletAddress,
          updatedAt: new Date(),
        })
        .where(eq(users.privyId, privyId))
        .returning();
      return updated;
    }

    const [user] = await db
      .insert(users)
      .values({
        privyId,
        email: data.email || null,
        walletAddress: data.walletAddress || null,
      })
      .returning();
    return user;
  }

  async linkTeam(privyId: string, teamId: number): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ teamId, updatedAt: new Date() })
      .where(eq(users.privyId, privyId))
      .returning();
    return user;
  }

  async incrementPromptCount(privyId: string): Promise<{ promptCount: number; isPremium: boolean } | undefined> {
    const [user] = await db
      .update(users)
      .set({
        promptCount: sql`${users.promptCount} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(users.privyId, privyId))
      .returning({ promptCount: users.promptCount, isPremium: users.isPremium });
    return user;
  }

  async getPromptStatus(privyId: string): Promise<{ promptCount: number; isPremium: boolean } | undefined> {
    const [user] = await db
      .select({ promptCount: users.promptCount, isPremium: users.isPremium })
      .from(users)
      .where(eq(users.privyId, privyId));
    return user;
  }

  async isUsernameTaken(username: string, excludePrivyId?: string): Promise<boolean> {
    const results = await db.select({ id: users.id, privyId: users.privyId }).from(users).where(eq(users.username, username));
    return results.some(r => r.privyId !== excludePrivyId);
  }

  async updateUsername(privyId: string, username: string): Promise<User | undefined> {
    const existing = await this.getUserByPrivyId(privyId);
    if (!existing || existing.usernameChangesLeft <= 0) return undefined;
    if (existing.username === username) return existing;

    const taken = await this.isUsernameTaken(username, privyId);
    if (taken) return undefined;

    const [updated] = await db
      .update(users)
      .set({
        username,
        usernameChangesLeft: existing.usernameChangesLeft - 1,
        updatedAt: new Date(),
      })
      .where(eq(users.privyId, privyId))
      .returning();
    return updated;
  }

  async updateTwitterHandle(privyId: string, twitterHandle: string | null): Promise<User | undefined> {
    const [updated] = await db
      .update(users)
      .set({ twitterHandle, updatedAt: new Date() })
      .where(eq(users.privyId, privyId))
      .returning();
    return updated;
  }
}

export const authStorage = new AuthStorage();
