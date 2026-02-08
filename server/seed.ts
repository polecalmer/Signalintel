import { db } from "./db";
import { players, fixtures, markets, orders, edgeSignals } from "@shared/schema";
import { sql } from "drizzle-orm";

export async function seedDatabase() {
  const existingPlayers = await db.select().from(players);
  if (existingPlayers.length > 0) {
    console.log("Database already seeded, skipping...");
    return;
  }

  console.log("Seeding database...");

  const insertedPlayers = await db.insert(players).values([
    { name: "Erling Haaland", team: "MCI", position: "FWD", price: 15.2, xG: 1.24, xA: 0.05, form: 8.2, ownership_pct: 72, total_points: 156, goals: 18, assists: 3, clean_sheets: 0, minutes_played: 1890 },
    { name: "Mohamed Salah", team: "LIV", position: "MID", price: 13.1, xG: 0.85, xA: 0.42, form: 7.5, ownership_pct: 45, total_points: 142, goals: 14, assists: 10, clean_sheets: 0, minutes_played: 2070 },
    { name: "Bukayo Saka", team: "ARS", position: "MID", price: 10.1, xG: 0.45, xA: 0.55, form: 6.8, ownership_pct: 58, total_points: 128, goals: 8, assists: 12, clean_sheets: 0, minutes_played: 1980 },
    { name: "Cole Palmer", team: "CHE", position: "MID", price: 10.8, xG: 0.62, xA: 0.35, form: 7.9, ownership_pct: 62, total_points: 135, goals: 12, assists: 8, clean_sheets: 0, minutes_played: 1800 },
    { name: "Alexander Isak", team: "NEW", position: "FWD", price: 8.4, xG: 0.78, xA: 0.12, form: 5.4, ownership_pct: 25, total_points: 98, goals: 10, assists: 2, clean_sheets: 0, minutes_played: 1620 },
    { name: "Bryan Mbeumo", team: "BRE", position: "MID", price: 7.2, xG: 0.42, xA: 0.18, form: 6.1, ownership_pct: 18, total_points: 88, goals: 7, assists: 5, clean_sheets: 0, minutes_played: 1710 },
    { name: "Gabriel Magalhaes", team: "ARS", position: "DEF", price: 6.1, xG: 0.15, xA: 0.02, form: 4.5, ownership_pct: 28, total_points: 95, goals: 4, assists: 1, clean_sheets: 12, minutes_played: 2070 },
    { name: "Pedro Porro", team: "TOT", position: "DEF", price: 5.8, xG: 0.08, xA: 0.22, form: 3.8, ownership_pct: 15, total_points: 72, goals: 2, assists: 5, clean_sheets: 5, minutes_played: 1800 },
    { name: "Joao Pedro", team: "BHA", position: "FWD", price: 5.7, xG: 0.35, xA: 0.15, form: 5.2, ownership_pct: 12, total_points: 75, goals: 6, assists: 4, clean_sheets: 0, minutes_played: 1530 },
    { name: "Yoane Wissa", team: "BRE", position: "FWD", price: 6.3, xG: 0.48, xA: 0.08, form: 6.5, ownership_pct: 14, total_points: 82, goals: 8, assists: 2, clean_sheets: 0, minutes_played: 1440 },
    { name: "Phil Foden", team: "MCI", position: "MID", price: 9.2, xG: 0.52, xA: 0.28, form: 4.1, ownership_pct: 22, total_points: 68, goals: 5, assists: 4, clean_sheets: 0, minutes_played: 1260 },
    { name: "Heung-Min Son", team: "TOT", position: "MID", price: 9.8, xG: 0.55, xA: 0.32, form: 5.8, ownership_pct: 20, total_points: 92, goals: 9, assists: 6, clean_sheets: 0, minutes_played: 1890 },
    { name: "Virgil van Dijk", team: "LIV", position: "DEF", price: 6.5, xG: 0.12, xA: 0.01, form: 5.2, ownership_pct: 32, total_points: 102, goals: 3, assists: 1, clean_sheets: 14, minutes_played: 2160 },
    { name: "William Saliba", team: "ARS", position: "DEF", price: 6.0, xG: 0.05, xA: 0.01, form: 4.8, ownership_pct: 35, total_points: 98, goals: 1, assists: 0, clean_sheets: 13, minutes_played: 2070 },
    { name: "Ollie Watkins", team: "AVL", position: "FWD", price: 8.8, xG: 0.65, xA: 0.18, form: 5.5, ownership_pct: 19, total_points: 85, goals: 9, assists: 4, clean_sheets: 0, minutes_played: 1800 },
    { name: "Jarrod Bowen", team: "WHU", position: "MID", price: 7.5, xG: 0.38, xA: 0.22, form: 4.2, ownership_pct: 10, total_points: 65, goals: 5, assists: 3, clean_sheets: 0, minutes_played: 1710 },
    { name: "Mateo Kovacic", team: "MCI", position: "MID", price: 5.0, xG: 0.12, xA: 0.08, form: 5.8, ownership_pct: 8, total_points: 72, goals: 3, assists: 2, clean_sheets: 8, minutes_played: 1980 },
    { name: "Trent Alexander-Arnold", team: "LIV", position: "DEF", price: 7.2, xG: 0.05, xA: 0.35, form: 6.2, ownership_pct: 30, total_points: 108, goals: 2, assists: 8, clean_sheets: 12, minutes_played: 1890 },
    { name: "Pervis Estupinan", team: "BHA", position: "DEF", price: 5.2, xG: 0.03, xA: 0.25, form: 5.5, ownership_pct: 11, total_points: 68, goals: 1, assists: 5, clean_sheets: 7, minutes_played: 1620 },
    { name: "David Raya", team: "ARS", position: "GK", price: 5.5, xG: 0.0, xA: 0.0, form: 5.0, ownership_pct: 28, total_points: 95, goals: 0, assists: 0, clean_sheets: 13, minutes_played: 2160 },
  ]).returning();

  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  await db.insert(fixtures).values([
    { home_team: "ARS", away_team: "IPS", gameweek: 23, home_difficulty: 1, away_difficulty: 5, kickoff_time: nextWeek, finished: false },
    { home_team: "MCI", away_team: "BRE", gameweek: 23, home_difficulty: 2, away_difficulty: 5, kickoff_time: nextWeek, finished: false },
    { home_team: "MUN", away_team: "LIV", gameweek: 23, home_difficulty: 4, away_difficulty: 4, kickoff_time: nextWeek, finished: false },
    { home_team: "NEW", away_team: "CRY", gameweek: 23, home_difficulty: 2, away_difficulty: 4, kickoff_time: nextWeek, finished: false },
    { home_team: "TOT", away_team: "CHE", gameweek: 23, home_difficulty: 3, away_difficulty: 3, kickoff_time: nextWeek, finished: false },
    { home_team: "AVL", away_team: "EVE", gameweek: 23, home_difficulty: 2, away_difficulty: 4, kickoff_time: nextWeek, finished: false },
    { home_team: "BHA", away_team: "BOU", gameweek: 23, home_difficulty: 2, away_difficulty: 3, kickoff_time: nextWeek, finished: false },
    { home_team: "WHU", away_team: "WOL", gameweek: 23, home_difficulty: 2, away_difficulty: 4, kickoff_time: nextWeek, finished: false },
    { home_team: "FUL", away_team: "NFO", gameweek: 23, home_difficulty: 3, away_difficulty: 3, kickoff_time: nextWeek, finished: false },
    { home_team: "LEI", away_team: "BUR", gameweek: 23, home_difficulty: 3, away_difficulty: 3, kickoff_time: nextWeek, finished: false },
    { home_team: "LIV", away_team: "ARS", gameweek: 24, home_difficulty: 3, away_difficulty: 4, kickoff_time: new Date(nextWeek.getTime() + 7 * 24 * 60 * 60 * 1000), finished: false },
    { home_team: "CHE", away_team: "MCI", gameweek: 24, home_difficulty: 4, away_difficulty: 4, kickoff_time: new Date(nextWeek.getTime() + 7 * 24 * 60 * 60 * 1000), finished: false },
  ]);

  const expiresAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  const insertedMarkets = await db.insert(markets).values([
    { name: "Liverpool vs Man City", category: "match", volume: 450000, change_pct: "+12%", status: "active", yes_price: 62, no_price: 38, expires_at: expiresAt },
    { name: "Real Madrid vs Barcelona", category: "match", volume: 380000, change_pct: "+5%", status: "active", yes_price: 55, no_price: 45, expires_at: expiresAt },
    { name: "Bayern vs Dortmund", category: "match", volume: 210000, change_pct: "+2%", status: "active", yes_price: 71, no_price: 29, expires_at: expiresAt },
    { name: "Inter vs Milan", category: "match", volume: 180000, change_pct: "+8%", status: "active", yes_price: 58, no_price: 42, expires_at: expiresAt },
    { name: "Arsenal vs Chelsea", category: "match", volume: 150000, change_pct: "-3%", status: "active", yes_price: 68, no_price: 32, expires_at: expiresAt },
    { name: "PSG vs Lyon", category: "match", volume: 120000, change_pct: "-1%", status: "active", yes_price: 75, no_price: 25, expires_at: expiresAt },
    { name: "Premier League Winner", category: "league", volume: 1200000, change_pct: "+15%", status: "active", yes_price: 42, no_price: 58, expires_at: expiresAt },
    { name: "La Liga Winner", category: "league", volume: 850000, change_pct: "+8%", status: "active", yes_price: 55, no_price: 45, expires_at: expiresAt },
    { name: "UCL Winner", category: "league", volume: 600000, change_pct: "+12%", status: "active", yes_price: 28, no_price: 72, expires_at: expiresAt },
    { name: "Serie A Winner", category: "league", volume: 450000, change_pct: "-2%", status: "active", yes_price: 65, no_price: 35, expires_at: expiresAt },
    { name: "Transfer Deadline Deals", category: "event", volume: 320000, change_pct: "+22%", status: "active", yes_price: 45, no_price: 55, expires_at: expiresAt },
    { name: "Manager Sacking", category: "event", volume: 280000, change_pct: "+18%", status: "active", yes_price: 38, no_price: 62, expires_at: expiresAt },
    { name: "Record Transfer Fee", category: "event", volume: 150000, change_pct: "+5%", status: "active", yes_price: 22, no_price: 78, expires_at: expiresAt },
    { name: "Haaland Golden Boot", category: "player", volume: 520000, change_pct: "+10%", status: "active", yes_price: 55, no_price: 45, expires_at: expiresAt },
    { name: "Salah 20+ Goals", category: "player", volume: 380000, change_pct: "+6%", status: "active", yes_price: 48, no_price: 52, expires_at: expiresAt },
    { name: "Palmer PFA POTY", category: "player", volume: 250000, change_pct: "+15%", status: "active", yes_price: 32, no_price: 68, expires_at: expiresAt },
    { name: "Saka Assists Record", category: "player", volume: 180000, change_pct: "-4%", status: "active", yes_price: 18, no_price: 82, expires_at: expiresAt },
  ]).returning();

  for (const market of insertedMarkets) {
    const basePrice = market.yes_price;
    const orderData = [];
    for (let i = 0; i < 5; i++) {
      orderData.push({
        market_id: market.id,
        side: "bid" as const,
        price: basePrice - (i + 1) * 2,
        shares: Math.floor(Math.random() * 500) + 100,
        total: (basePrice - (i + 1) * 2) * (Math.floor(Math.random() * 500) + 100),
      });
      orderData.push({
        market_id: market.id,
        side: "ask" as const,
        price: basePrice + (i + 1) * 2,
        shares: Math.floor(Math.random() * 500) + 100,
        total: (basePrice + (i + 1) * 2) * (Math.floor(Math.random() * 500) + 100),
      });
    }
    await db.insert(orders).values(orderData);
  }

  const playerMap = new Map(insertedPlayers.map(p => [p.name, p.id]));

  await db.insert(edgeSignals).values([
    { player_id: playerMap.get("Cole Palmer")!, market_name: "Anytime G/A", edge_pct: "+13%", market_prob: 42, model_prob: 55 },
    { player_id: playerMap.get("Gabriel Magalhaes")!, market_name: "Clean Sheet", edge_pct: "+10%", market_prob: 38, model_prob: 48 },
    { player_id: playerMap.get("Erling Haaland")!, market_name: "Hat-trick", edge_pct: "+4%", market_prob: 8, model_prob: 12 },
    { player_id: playerMap.get("Bukayo Saka")!, market_name: "Assist", edge_pct: "+3%", market_prob: 32, model_prob: 35 },
    { player_id: playerMap.get("Mohamed Salah")!, market_name: "Anytime Goal", edge_pct: "+8%", market_prob: 45, model_prob: 53 },
    { player_id: playerMap.get("Alexander Isak")!, market_name: "First Goal", edge_pct: "+6%", market_prob: 15, model_prob: 21 },
  ]);

  console.log("Database seeded successfully!");
}
