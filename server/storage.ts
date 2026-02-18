import { eq, sql, desc, inArray } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "./db";
import {
  type LegacyUser, type InsertLegacyUser, legacyUsers,
  type Player, type InsertPlayer, players,
  type Fixture, type InsertFixture, fixtures,
  type Market, type InsertMarket, markets,
  type Trade, type InsertTrade, trades,
  type Position, type InsertPosition, positions,
  type Order, type InsertOrder, orders,
  type EdgeSignal, type InsertEdgeSignal, edgeSignals,
  signalVotes, signalUsers,
  type SignalVote, type SignalUser,
  type Feedback, type InsertFeedback, feedback,
  type PolymarketAccount, type InsertPolymarketAccount, polymarketAccounts,
} from "@shared/schema";

const BCRYPT_ROUNDS = 10;

export interface IStorage {
  getLegacyUser(id: string): Promise<LegacyUser | undefined>;
  getLegacyUserByUsername(username: string): Promise<LegacyUser | undefined>;
  createLegacyUser(user: InsertLegacyUser): Promise<LegacyUser>;
  verifyPassword(username: string, password: string): Promise<LegacyUser | null>;

  getPlayers(): Promise<Player[]>;
  getPlayer(id: string): Promise<Player | undefined>;
  createPlayer(player: InsertPlayer): Promise<Player>;

  getFixtures(gameweek?: number): Promise<Fixture[]>;
  createFixture(fixture: InsertFixture): Promise<Fixture>;

  getMarkets(category?: string): Promise<Market[]>;
  getMarket(id: string): Promise<Market | undefined>;
  createMarket(market: InsertMarket): Promise<Market>;

  getTrades(userId?: string): Promise<Trade[]>;
  createTrade(trade: InsertTrade): Promise<Trade>;

  getPositions(userId: string): Promise<Position[]>;
  createPosition(position: InsertPosition): Promise<Position>;
  updatePosition(id: string, updates: Partial<Position>): Promise<Position | undefined>;

  getOrders(marketId: string): Promise<Order[]>;
  createOrder(order: InsertOrder): Promise<Order>;

  getEdgeSignals(): Promise<EdgeSignal[]>;
  createEdgeSignal(signal: InsertEdgeSignal): Promise<EdgeSignal>;

  createOrUpdateSignal(marketId: string, fingerprint: string, signal: string): Promise<SignalVote>;
  getUserSignal(marketId: string, fingerprint: string): Promise<SignalVote | undefined>;
  getUserSignals(fingerprint: string): Promise<SignalVote[]>;
  getSignalAggs(marketIds: string[]): Promise<Record<string, { yes_too_low: number; yes_too_high: number; total: number }>>;
  getSignalUser(fingerprint: string): Promise<SignalUser | undefined>;
  getLeaderboard(limit?: number): Promise<SignalUser[]>;

  createFeedback(entry: InsertFeedback): Promise<Feedback>;

  getPolymarketAccount(userId: string): Promise<PolymarketAccount | undefined>;
  getPolymarketAccountByEoa(eoaAddress: string): Promise<PolymarketAccount | undefined>;
  upsertPolymarketAccount(data: InsertPolymarketAccount): Promise<PolymarketAccount>;
  updatePolymarketAccount(userId: string, updates: Partial<PolymarketAccount>): Promise<PolymarketAccount | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getLegacyUser(id: string): Promise<LegacyUser | undefined> {
    const [user] = await db.select().from(legacyUsers).where(eq(legacyUsers.id, id));
    return user;
  }

  async getLegacyUserByUsername(username: string): Promise<LegacyUser | undefined> {
    const [user] = await db.select().from(legacyUsers).where(eq(legacyUsers.username, username));
    return user;
  }

  async createLegacyUser(user: InsertLegacyUser): Promise<LegacyUser> {
    const hashedPassword = await bcrypt.hash(user.password, BCRYPT_ROUNDS);
    const [created] = await db
      .insert(legacyUsers)
      .values({ ...user, password: hashedPassword })
      .returning();
    return created;
  }

  async verifyPassword(username: string, password: string): Promise<LegacyUser | null> {
    const user = await this.getLegacyUserByUsername(username);
    if (!user) return null;
    const match = await bcrypt.compare(password, user.password);
    return match ? user : null;
  }

  async getPlayers(): Promise<Player[]> {
    return db.select().from(players);
  }

  async getPlayer(id: string): Promise<Player | undefined> {
    const [player] = await db.select().from(players).where(eq(players.id, id));
    return player;
  }

  async createPlayer(player: InsertPlayer): Promise<Player> {
    const [created] = await db.insert(players).values(player).returning();
    return created;
  }

  async getFixtures(gameweek?: number): Promise<Fixture[]> {
    if (gameweek) {
      return db.select().from(fixtures).where(eq(fixtures.gameweek, gameweek));
    }
    return db.select().from(fixtures);
  }

  async createFixture(fixture: InsertFixture): Promise<Fixture> {
    const [created] = await db.insert(fixtures).values(fixture).returning();
    return created;
  }

  async getMarkets(category?: string): Promise<Market[]> {
    if (category) {
      return db.select().from(markets).where(eq(markets.category, category));
    }
    return db.select().from(markets);
  }

  async getMarket(id: string): Promise<Market | undefined> {
    const [market] = await db.select().from(markets).where(eq(markets.id, id));
    return market;
  }

  async createMarket(market: InsertMarket): Promise<Market> {
    const [created] = await db.insert(markets).values(market).returning();
    return created;
  }

  async getTrades(userId?: string): Promise<Trade[]> {
    if (userId) {
      return db.select().from(trades).where(eq(trades.user_id, userId));
    }
    return db.select().from(trades);
  }

  async createTrade(trade: InsertTrade): Promise<Trade> {
    const [created] = await db.insert(trades).values(trade).returning();
    return created;
  }

  async getPositions(userId: string): Promise<Position[]> {
    return db.select().from(positions).where(eq(positions.user_id, userId));
  }

  async createPosition(position: InsertPosition): Promise<Position> {
    const [created] = await db.insert(positions).values(position).returning();
    return created;
  }

  async updatePosition(id: string, updates: Partial<Position>): Promise<Position | undefined> {
    const [updated] = await db.update(positions).set(updates).where(eq(positions.id, id)).returning();
    return updated;
  }

  async getOrders(marketId: string): Promise<Order[]> {
    return db.select().from(orders).where(eq(orders.market_id, marketId));
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [created] = await db.insert(orders).values(order).returning();
    return created;
  }

  async getEdgeSignals(): Promise<EdgeSignal[]> {
    return db.select().from(edgeSignals);
  }

  async createEdgeSignal(signal: InsertEdgeSignal): Promise<EdgeSignal> {
    const [created] = await db.insert(edgeSignals).values(signal).returning();
    return created;
  }

  async createOrUpdateSignal(marketId: string, fingerprint: string, signal: string): Promise<SignalVote> {
    return await db.transaction(async (tx) => {
      const [existing] = await tx.select().from(signalVotes)
        .where(sql`${signalVotes.marketId} = ${marketId} AND ${signalVotes.fingerprint} = ${fingerprint}`);

      const isNew = !existing;
      const isChange = existing && existing.signal !== signal;

      const [vote] = await tx
        .insert(signalVotes)
        .values({ marketId, fingerprint, signal })
        .onConflictDoUpdate({
          target: [signalVotes.marketId, signalVotes.fingerprint],
          set: { signal, updatedAt: new Date() },
        })
        .returning();

      if (isNew) {
        await tx
          .insert(signalUsers)
          .values({ fingerprint, totalSignals: 1, streak: 1, lastSignalAt: new Date() })
          .onConflictDoUpdate({
            target: signalUsers.fingerprint,
            set: {
              totalSignals: sql`${signalUsers.totalSignals} + 1`,
              streak: sql`${signalUsers.streak} + 1`,
              lastSignalAt: new Date(),
            },
          });
      } else if (isChange) {
        await tx
          .update(signalUsers)
          .set({ lastSignalAt: new Date() })
          .where(eq(signalUsers.fingerprint, fingerprint));
      }

      return vote;
    });
  }

  async getUserSignal(marketId: string, fingerprint: string): Promise<SignalVote | undefined> {
    const [vote] = await db.select().from(signalVotes)
      .where(sql`${signalVotes.marketId} = ${marketId} AND ${signalVotes.fingerprint} = ${fingerprint}`);
    return vote;
  }

  async getUserSignals(fingerprint: string): Promise<SignalVote[]> {
    return db.select().from(signalVotes).where(eq(signalVotes.fingerprint, fingerprint));
  }

  async getSignalAggs(marketIds: string[]): Promise<Record<string, { yes_too_low: number; yes_too_high: number; total: number }>> {
    if (marketIds.length === 0) return {};
    const rows = await db.select({
      marketId: signalVotes.marketId,
      signal: signalVotes.signal,
      count: sql<number>`count(*)::int`,
    }).from(signalVotes)
      .where(inArray(signalVotes.marketId, marketIds))
      .groupBy(signalVotes.marketId, signalVotes.signal);

    const result: Record<string, { yes_too_low: number; yes_too_high: number; total: number }> = {};
    for (const row of rows) {
      if (!result[row.marketId]) {
        result[row.marketId] = { yes_too_low: 0, yes_too_high: 0, total: 0 };
      }
      if (row.signal === "yes_too_low") {
        result[row.marketId].yes_too_low = row.count;
      } else {
        result[row.marketId].yes_too_high = row.count;
      }
      result[row.marketId].total += row.count;
    }
    return result;
  }

  async getSignalUser(fingerprint: string): Promise<SignalUser | undefined> {
    const [user] = await db.select().from(signalUsers).where(eq(signalUsers.fingerprint, fingerprint));
    return user;
  }

  async getLeaderboard(limit = 10): Promise<SignalUser[]> {
    return db.select().from(signalUsers).orderBy(desc(signalUsers.totalSignals)).limit(limit);
  }

  async createFeedback(entry: InsertFeedback): Promise<Feedback> {
    const [created] = await db.insert(feedback).values(entry).returning();
    return created;
  }

  async getPolymarketAccount(userId: string): Promise<PolymarketAccount | undefined> {
    const [account] = await db.select().from(polymarketAccounts).where(eq(polymarketAccounts.userId, userId));
    return account;
  }

  async getPolymarketAccountByEoa(eoaAddress: string): Promise<PolymarketAccount | undefined> {
    const [account] = await db.select().from(polymarketAccounts).where(eq(polymarketAccounts.eoaAddress, eoaAddress));
    return account;
  }

  async upsertPolymarketAccount(data: InsertPolymarketAccount): Promise<PolymarketAccount> {
    const [account] = await db
      .insert(polymarketAccounts)
      .values(data)
      .onConflictDoUpdate({
        target: polymarketAccounts.userId,
        set: { ...data, updatedAt: new Date() },
      })
      .returning();
    return account;
  }

  async updatePolymarketAccount(userId: string, updates: Partial<PolymarketAccount>): Promise<PolymarketAccount | undefined> {
    const [updated] = await db
      .update(polymarketAccounts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(polymarketAccounts.userId, userId))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
