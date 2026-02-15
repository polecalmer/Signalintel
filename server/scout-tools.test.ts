import { describe, it, expect } from "vitest";

function scoreMatch(query: string, name: string): number {
  const q = query.toLowerCase().trim();
  const n = name.toLowerCase().trim();
  if (n === q) return 100;
  if (n.includes(q)) return 80;
  const parts = q.split(/\s+/);
  const nameParts = n.split(/\s+/);
  let matched = 0;
  for (const p of parts) {
    if (p.length > 1 && p.endsWith(".")) {
      const initial = p[0];
      if (nameParts.some((np) => np[0] === initial)) {
        matched++;
      }
    } else if (nameParts.some((np) => np.includes(p))) {
      matched++;
    }
  }
  return parts.length > 0 ? (matched / parts.length) * 70 : 0;
}

describe("Player name matching", () => {
  const players = [
    "Erling Haaland",
    "Mohamed Salah",
    "Bruno Fernandes",
    "Martin Ødegaard",
    "Marcus Rashford",
    "Marcus Thuram",
  ];

  function bestMatch(query: string): string {
    let best = "";
    let bestScore = 0;
    for (const p of players) {
      const s = scoreMatch(query, p);
      if (s > bestScore) {
        bestScore = s;
        best = p;
      }
    }
    return best;
  }

  it("matches exact full name", () => {
    expect(bestMatch("Erling Haaland")).toBe("Erling Haaland");
  });

  it("matches surname only", () => {
    expect(bestMatch("Salah")).toBe("Mohamed Salah");
  });

  it("matches initial-dot format (M.Fernandes)", () => {
    expect(bestMatch("B. Fernandes")).toBe("Bruno Fernandes");
  });

  it("matches partial name", () => {
    expect(bestMatch("Haaland")).toBe("Erling Haaland");
  });

  it("disambiguates similar names", () => {
    const rashfordScore = scoreMatch("Rashford", "Marcus Rashford");
    const thuramScore = scoreMatch("Rashford", "Marcus Thuram");
    expect(rashfordScore).toBeGreaterThan(thuramScore);
  });
});

describe("Hallucination firewall logic", () => {
  function checkForFabricatedNumbers(
    text: string,
    toolData: string[],
  ): string[] {
    const flags: string[] = [];
    const numberPattern = /\b(\d{2,}(?:\.\d+)?%?)\b/g;
    const matches = text.match(numberPattern) || [];
    const toolText = toolData.join(" ");

    for (const num of matches) {
      const cleanNum = num.replace("%", "");
      if (parseFloat(cleanNum) > 10 && !toolText.includes(cleanNum)) {
        flags.push(`Unverified number: ${num}`);
      }
    }
    return flags;
  }

  it("passes when all numbers are present in tool data", () => {
    const text = "Haaland has 22 goals and 187 points";
    const toolData = ["Goals: 22, Assists: 6, Points: 187"];
    const flags = checkForFabricatedNumbers(text, toolData);
    expect(flags).toHaveLength(0);
  });

  it("flags numbers not in tool data", () => {
    const text = "Haaland has 35 goals this season";
    const toolData = ["Goals: 22, Assists: 6, Points: 187"];
    const flags = checkForFabricatedNumbers(text, toolData);
    expect(flags.length).toBeGreaterThan(0);
    expect(flags[0]).toContain("35");
  });

  it("ignores small numbers", () => {
    const text = "He scored 3 goals in 5 games";
    const toolData = ["Some unrelated data"];
    const flags = checkForFabricatedNumbers(text, toolData);
    expect(flags).toHaveLength(0);
  });
});
