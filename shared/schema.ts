import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, real, timestamp, serial, uniqueIndex, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const legacyUsers = pgTable("legacy_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique("legacy_users_username_unique"),
  password: text("password").notNull(),
});

export const insertLegacyUserSchema = createInsertSchema(legacyUsers).pick({
  username: true,
  password: true,
});

export type InsertLegacyUser = z.infer<typeof insertLegacyUserSchema>;
export type LegacyUser = typeof legacyUsers.$inferSelect;

export * from "./models/auth";

export const players = pgTable("players", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  team: text("team").notNull(),
  position: text("position").notNull(),
  price: real("price").notNull(),
  xG: real("xg").notNull(),
  xA: real("xa").notNull(),
  form: real("form").notNull(),
  ownership_pct: real("ownership_pct").notNull(),
  total_points: integer("total_points").notNull(),
  goals: integer("goals").notNull(),
  assists: integer("assists").notNull(),
  clean_sheets: integer("clean_sheets").notNull(),
  minutes_played: integer("minutes_played").notNull(),
});

export const insertPlayerSchema = createInsertSchema(players).omit({ id: true });
export type InsertPlayer = z.infer<typeof insertPlayerSchema>;
export type Player = typeof players.$inferSelect;

export const fixtures = pgTable("fixtures", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  home_team: text("home_team").notNull(),
  away_team: text("away_team").notNull(),
  gameweek: integer("gameweek").notNull(),
  home_difficulty: integer("home_difficulty").notNull(),
  away_difficulty: integer("away_difficulty").notNull(),
  kickoff_time: timestamp("kickoff_time").notNull(),
  home_score: integer("home_score"),
  away_score: integer("away_score"),
  finished: boolean("finished").notNull().default(false),
});

export const insertFixtureSchema = createInsertSchema(fixtures).omit({ id: true });
export type InsertFixture = z.infer<typeof insertFixtureSchema>;
export type Fixture = typeof fixtures.$inferSelect;

export const markets = pgTable("markets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  category: text("category").notNull(),
  volume: integer("volume").notNull(),
  change_pct: text("change_pct").notNull(),
  status: text("status").notNull().default("active"),
  yes_price: real("yes_price").notNull(),
  no_price: real("no_price").notNull(),
  created_at: timestamp("created_at").notNull().defaultNow(),
  expires_at: timestamp("expires_at").notNull(),
});

export const insertMarketSchema = createInsertSchema(markets).omit({ id: true });
export type InsertMarket = z.infer<typeof insertMarketSchema>;
export type Market = typeof markets.$inferSelect;

export const trades = pgTable("trades", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  user_id: varchar("user_id").notNull(),
  market_id: varchar("market_id").notNull().references(() => markets.id),
  side: text("side").notNull(),
  type: text("type").notNull(),
  price: real("price").notNull(),
  amount: integer("amount").notNull(),
  total: real("total").notNull(),
  created_at: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("trades_user_id_idx").on(table.user_id),
  index("trades_market_id_idx").on(table.market_id),
]);

export const insertTradeSchema = createInsertSchema(trades).omit({ id: true });
export type InsertTrade = z.infer<typeof insertTradeSchema>;
export type Trade = typeof trades.$inferSelect;

export const positions = pgTable("positions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  user_id: varchar("user_id").notNull(),
  market_id: varchar("market_id").notNull().references(() => markets.id),
  side: text("side").notNull(),
  shares: integer("shares").notNull(),
  avg_price: real("avg_price").notNull(),
  current_value: real("current_value").notNull(),
}, (table) => [
  index("positions_user_id_idx").on(table.user_id),
  index("positions_market_id_idx").on(table.market_id),
]);

export const insertPositionSchema = createInsertSchema(positions).omit({ id: true });
export type InsertPosition = z.infer<typeof insertPositionSchema>;
export type Position = typeof positions.$inferSelect;

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  market_id: varchar("market_id").notNull().references(() => markets.id),
  side: text("side").notNull(),
  price: real("price").notNull(),
  shares: integer("shares").notNull(),
  total: real("total").notNull(),
}, (table) => [
  index("orders_market_id_idx").on(table.market_id),
]);

export const insertOrderSchema = createInsertSchema(orders).omit({ id: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

export const edgeSignals = pgTable("edge_signals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  player_id: varchar("player_id").notNull().references(() => players.id),
  market_name: text("market_name").notNull(),
  edge_pct: text("edge_pct").notNull(),
  market_prob: integer("market_prob").notNull(),
  model_prob: integer("model_prob").notNull(),
});

export const insertEdgeSignalSchema = createInsertSchema(edgeSignals).omit({ id: true });
export type InsertEdgeSignal = z.infer<typeof insertEdgeSignalSchema>;
export type EdgeSignal = typeof edgeSignals.$inferSelect;

export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => [
  index("messages_conversation_id_idx").on(table.conversationId),
]);

export const insertConversationSchema = createInsertSchema(conversations).omit({ id: true, createdAt: true });
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversations.$inferSelect;

export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true });
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type ChatMessage = typeof messages.$inferSelect;

export const statusPageViews = pgTable("status_page_views", {
  id: serial("id").primaryKey(),
  page: text("page").notNull(),
  ip: text("ip").notNull(),
  timestamp: timestamp("timestamp").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => [
  index("status_page_views_timestamp_idx").on(table.timestamp),
]);

export const statusTotals = pgTable("status_totals", {
  id: integer("id").primaryKey().default(1),
  totalPageViews: integer("total_page_views").notNull().default(0),
  totalUniqueSessions: integer("total_unique_sessions").notNull().default(0),
  totalUniqueUsers: integer("total_unique_users").notNull().default(0),
});

export const statusDailyStats = pgTable("status_daily_stats", {
  id: serial("id").primaryKey(),
  date: text("date").notNull().unique(),
  views: integer("views").notNull().default(0),
  users: integer("users").notNull().default(0),
});

export const statusWeeklyStats = pgTable("status_weekly_stats", {
  id: serial("id").primaryKey(),
  week: text("week").notNull().unique(),
  views: integer("views").notNull().default(0),
  users: integer("users").notNull().default(0),
});

export const statusDailyIps = pgTable("status_daily_ips", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(),
  ip: text("ip").notNull(),
}, (table) => [
  uniqueIndex("status_daily_ips_date_ip_idx").on(table.date, table.ip),
]);

export const statusWeeklyIps = pgTable("status_weekly_ips", {
  id: serial("id").primaryKey(),
  week: text("week").notNull(),
  ip: text("ip").notNull(),
}, (table) => [
  uniqueIndex("status_weekly_ips_week_ip_idx").on(table.week, table.ip),
]);

export const statusAllTimeIps = pgTable("status_all_time_ips", {
  id: serial("id").primaryKey(),
  ip: text("ip").notNull().unique(),
});

export const statusAllTimeSessions = pgTable("status_all_time_sessions", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull().unique(),
});

export const signalVotes = pgTable("signal_votes", {
  id: serial("id").primaryKey(),
  marketId: text("market_id").notNull(),
  fingerprint: text("fingerprint").notNull(),
  signal: text("signal").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("signal_votes_market_fp_idx").on(table.marketId, table.fingerprint),
  index("signal_votes_market_idx").on(table.marketId),
]);

export const insertSignalVoteSchema = createInsertSchema(signalVotes).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSignalVote = z.infer<typeof insertSignalVoteSchema>;
export type SignalVote = typeof signalVotes.$inferSelect;

export const feedback = pgTable("feedback", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  email: text("email"),
  category: text("category").notNull(),
  message: text("message").notNull(),
  page: text("page"),
  rating: integer("rating"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertFeedbackSchema = createInsertSchema(feedback).omit({ id: true, createdAt: true });
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type Feedback = typeof feedback.$inferSelect;

export const polymarketAccounts = pgTable("polymarket_accounts", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  eoaAddress: text("eoa_address").notNull(),
  safeAddress: text("safe_address"),
  apiKey: text("api_key"),
  apiSecret: text("api_secret"),
  apiPassphrase: text("api_passphrase"),
  approvalsComplete: boolean("approvals_complete").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPolymarketAccountSchema = createInsertSchema(polymarketAccounts).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPolymarketAccount = z.infer<typeof insertPolymarketAccountSchema>;
export type PolymarketAccount = typeof polymarketAccounts.$inferSelect;

export const signalUsers = pgTable("signal_users", {
  id: serial("id").primaryKey(),
  fingerprint: text("fingerprint").notNull().unique(),
  totalSignals: integer("total_signals").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  lastSignalAt: timestamp("last_signal_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type SignalUser = typeof signalUsers.$inferSelect;
