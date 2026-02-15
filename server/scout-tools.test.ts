import { describe, it, expect } from "vitest";
import { classifyIntent, runHallucinationFirewall, findPlayers } from "./scout-tools";

describe("classifyIntent", () => {
  it("classifies simple lookups", () => {
    expect(classifyIntent("How many points does Haaland have?", false)).toBe("simple_lookup");
    expect(classifyIntent("What is Salah's form?", false)).toBe("simple_lookup");
  });

  it("classifies comparative analysis", () => {
    expect(classifyIntent("Haaland vs Salah", false)).toBe("comparative_analysis");
    expect(classifyIntent("Should I get Palmer or Saka?", false)).toBe("comparative_analysis");
    expect(classifyIntent("Who is better to captain?", false)).toBe("comparative_analysis");
  });

  it("classifies complex strategy", () => {
    expect(classifyIntent("Plan my wildcard strategy", false)).toBe("complex_strategy");
    expect(classifyIntent("How do I climb my mini-league?", false)).toBe("complex_strategy");
    expect(classifyIntent("What's the best DGW plan?", false)).toBe("complex_strategy");
  });

  it("promotes to complex_strategy when user has team and asks for advice", () => {
    expect(classifyIntent("What should I do with my team?", true)).toBe("complex_strategy");
    expect(classifyIntent("Suggest transfers for my squad", true)).toBe("complex_strategy");
  });

  it("does not promote to complex without team ID", () => {
    const result = classifyIntent("What should I do?", false);
    expect(result).not.toBe("complex_strategy");
  });
});

describe("runHallucinationFirewall", () => {
  it("passes clean responses with verified data", () => {
    const response = "Haaland has 22 goals and is priced at £14.0m with 45.2% ownership";
    const toolData = ["Goals: 22, £14.0m, Own: 45.2%, 45.2% owned"];
    const result = runHallucinationFirewall(response, toolData);
    expect(result.passed).toBe(true);
    expect(result.flags).toHaveLength(0);
  });

  it("flags unverified prices", () => {
    const response = "Haaland is priced at £14.5m";
    const toolData = ["Price: £14.0m"];
    const result = runHallucinationFirewall(response, toolData);
    expect(result.passed).toBe(false);
    expect(result.flags.some((f) => f.includes("Unverified price"))).toBe(true);
  });

  it("flags unverified goal counts", () => {
    const response = "Haaland has scored 35 goals this season";
    const toolData = ["Goals: 22"];
    const result = runHallucinationFirewall(response, toolData);
    expect(result.passed).toBe(false);
    expect(result.flags.some((f) => f.includes("Unverified goal count"))).toBe(true);
  });

  it("flags unverified assist counts", () => {
    const response = "He has 15 assists this season";
    const toolData = ["Assists: 6"];
    const result = runHallucinationFirewall(response, toolData);
    expect(result.passed).toBe(false);
    expect(result.flags.some((f) => f.includes("Unverified assist count"))).toBe(true);
  });

  it("flags unverified ownership percentages", () => {
    const response = "He is 78.5% owned across all managers";
    const toolData = ["Own: 45.2%"];
    const result = runHallucinationFirewall(response, toolData);
    expect(result.passed).toBe(false);
    expect(result.flags.some((f) => f.includes("Unverified ownership"))).toBe(true);
  });

  it("flags narrative fabrication language", () => {
    const response = "Arsenal historically tend to struggle in these fixtures";
    const toolData = ["Arsenal: 57 pts, 2nd"];
    const result = runHallucinationFirewall(response, toolData);
    expect(result.passed).toBe(false);
    expect(result.flags.some((f) => f.includes("Narrative language"))).toBe(true);
  });

  it("returns cleaned response", () => {
    const response = "Clean response with verified data";
    const toolData = ["some data"];
    const result = runHallucinationFirewall(response, toolData);
    expect(result.cleanedResponse).toBe(response);
  });
});

describe("findPlayers", () => {
  const mockBootstrap = {
    events: [
      { id: 26, is_current: true, is_next: false },
      { id: 27, is_current: false, is_next: true },
    ],
    teams: [
      { id: 1, name: "Manchester City", short_name: "MCI" },
      { id: 2, name: "Liverpool", short_name: "LIV" },
    ],
    element_types: [
      { id: 1, singular_name_short: "GKP" },
      { id: 2, singular_name_short: "DEF" },
      { id: 3, singular_name_short: "MID" },
      { id: 4, singular_name_short: "FWD" },
    ],
    elements: [
      {
        id: 1,
        web_name: "Haaland",
        first_name: "Erling",
        second_name: "Haaland",
        team: 1,
        element_type: 4,
        now_cost: 140,
        total_points: 187,
        goals_scored: 22,
        assists: 6,
        form: "8.5",
        selected_by_percent: "45.2",
        minutes: 2100,
      },
      {
        id: 2,
        web_name: "Salah",
        first_name: "Mohamed",
        second_name: "Salah",
        team: 2,
        element_type: 3,
        now_cost: 130,
        total_points: 200,
        goals_scored: 18,
        assists: 12,
        form: "9.0",
        selected_by_percent: "55.0",
        minutes: 2400,
      },
      {
        id: 3,
        web_name: "Fernandes",
        first_name: "Bruno",
        second_name: "Fernandes",
        team: 1,
        element_type: 3,
        now_cost: 85,
        total_points: 130,
        goals_scored: 8,
        assists: 10,
        form: "6.2",
        selected_by_percent: "12.3",
        minutes: 1800,
      },
    ],
  };

  it("finds player by exact surname", () => {
    const results = findPlayers(mockBootstrap, ["Haaland"]);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name).toBe("Haaland");
  });

  it("finds player by full name", () => {
    const results = findPlayers(mockBootstrap, ["Mohamed Salah"]);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name).toBe("Salah");
  });

  it("finds player by initial-dot format", () => {
    const results = findPlayers(mockBootstrap, ["B. Fernandes"]);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name).toBe("Fernandes");
  });

  it("returns object with stats", () => {
    const results = findPlayers(mockBootstrap, ["Haaland"]);
    expect(results[0].total_points).toBe(187);
    expect(results[0].goals).toBe(22);
    expect(results[0].position).toBe("FWD");
    expect(results[0].club).toBe("MCI");
  });

  it("returns empty array for unknown player", () => {
    const results = findPlayers(mockBootstrap, ["Nonexistent Player"]);
    expect(results).toHaveLength(0);
  });
});
