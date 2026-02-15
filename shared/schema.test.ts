import { describe, it, expect } from "vitest";
import { insertUserSchema, insertPlayerSchema, insertFixtureSchema, insertMarketSchema } from "./schema";

describe("Schema validation", () => {
  describe("insertUserSchema", () => {
    it("accepts valid user data", () => {
      const result = insertUserSchema.safeParse({
        username: "testuser",
        password: "securepass123",
      });
      expect(result.success).toBe(true);
    });

    it("rejects missing username", () => {
      const result = insertUserSchema.safeParse({
        password: "securepass123",
      });
      expect(result.success).toBe(false);
    });

    it("rejects missing password", () => {
      const result = insertUserSchema.safeParse({
        username: "testuser",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("insertPlayerSchema", () => {
    it("accepts valid player data", () => {
      const result = insertPlayerSchema.safeParse({
        name: "Erling Haaland",
        team: "Man City",
        position: "FWD",
        price: 14.0,
        xG: 20.5,
        xA: 3.2,
        form: 8.5,
        ownership_pct: 45.2,
        total_points: 187,
        goals: 22,
        assists: 6,
        clean_sheets: 0,
        minutes_played: 2100,
      });
      expect(result.success).toBe(true);
    });

    it("rejects player missing required fields", () => {
      const result = insertPlayerSchema.safeParse({
        name: "Haaland",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("insertMarketSchema", () => {
    it("accepts valid market data", () => {
      const result = insertMarketSchema.safeParse({
        name: "Man City to win EPL",
        category: "outrights",
        yes_price: 0.28,
        no_price: 0.72,
        volume: 150000,
        change_pct: "+2.5%",
        status: "active",
        created_at: new Date(),
        expires_at: new Date("2026-05-25"),
      });
      expect(result.success).toBe(true);
    });
  });

  describe("insertFixtureSchema", () => {
    it("accepts valid fixture data", () => {
      const result = insertFixtureSchema.safeParse({
        home_team: "Arsenal",
        away_team: "Chelsea",
        gameweek: 27,
        home_difficulty: 3,
        away_difficulty: 4,
        kickoff_time: new Date("2026-03-01T15:00:00Z"),
        finished: false,
      });
      expect(result.success).toBe(true);
    });
  });
});
