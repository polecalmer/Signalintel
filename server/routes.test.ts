import { describe, it, expect, vi, beforeEach } from "vitest";
import type { IStorage } from "./storage";

function createMockStorage(): IStorage {
  return {
    getUser: vi.fn().mockResolvedValue(undefined),
    getUserByUsername: vi.fn().mockResolvedValue(undefined),
    createUser: vi.fn().mockResolvedValue({ id: "1", username: "test", password: "hash" }),
    verifyPassword: vi.fn().mockResolvedValue(null),
    getPlayers: vi.fn().mockResolvedValue([
      {
        id: "p1",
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
      },
    ]),
    getPlayer: vi.fn().mockImplementation(async (id: string) => {
      if (id === "p1")
        return {
          id: "p1",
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
        };
      return undefined;
    }),
    createPlayer: vi.fn(),
    getFixtures: vi.fn().mockResolvedValue([]),
    createFixture: vi.fn(),
    getMarkets: vi.fn().mockResolvedValue([]),
    getMarket: vi.fn().mockResolvedValue(undefined),
    createMarket: vi.fn(),
    getTrades: vi.fn().mockResolvedValue([]),
    createTrade: vi.fn(),
    getPositions: vi.fn().mockResolvedValue([]),
    createPosition: vi.fn(),
    updatePosition: vi.fn(),
    getOrders: vi.fn().mockResolvedValue([]),
    createOrder: vi.fn(),
    getEdgeSignals: vi.fn().mockResolvedValue([]),
    createEdgeSignal: vi.fn(),
  };
}

describe("Storage interface", () => {
  let storage: IStorage;

  beforeEach(() => {
    storage = createMockStorage();
  });

  it("getPlayers returns player list", async () => {
    const players = await storage.getPlayers();
    expect(players).toHaveLength(1);
    expect(players[0].name).toBe("Erling Haaland");
    expect(players[0].position).toBe("FWD");
  });

  it("getPlayer returns player by id", async () => {
    const player = await storage.getPlayer("p1");
    expect(player).toBeDefined();
    expect(player!.name).toBe("Erling Haaland");
    expect(player!.total_points).toBe(187);
  });

  it("getPlayer returns undefined for unknown id", async () => {
    const player = await storage.getPlayer("unknown");
    expect(player).toBeUndefined();
  });

  it("getFixtures returns empty array when no fixtures", async () => {
    const fixtures = await storage.getFixtures();
    expect(fixtures).toEqual([]);
  });

  it("getTrades returns empty array when no trades", async () => {
    const trades = await storage.getTrades();
    expect(trades).toEqual([]);
  });

  it("getEdgeSignals returns empty array when no signals", async () => {
    const signals = await storage.getEdgeSignals();
    expect(signals).toEqual([]);
  });
});
