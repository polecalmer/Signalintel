import { sql } from "drizzle-orm";
import { index, integer, boolean, jsonb, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  privyId: varchar("privy_id").notNull().unique(),
  email: varchar("email"),
  walletAddress: varchar("wallet_address"),
  teamId: integer("team_id"),
  promptCount: integer("prompt_count").notNull().default(0),
  isPremium: boolean("is_premium").notNull().default(false),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  username: varchar("username", { length: 30 }),
  twitterHandle: varchar("twitter_handle", { length: 50 }),
  usernameChangesLeft: integer("username_changes_left").notNull().default(3),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
