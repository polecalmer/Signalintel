import type { Express } from "express";
import { authStorage } from "./storage";
import { z } from "zod";

const FREE_PROMPT_LIMIT = 5;

const profileSchema = z.object({
  privyId: z.string().min(1).max(255),
  email: z.string().email().max(255).optional().nullable(),
  walletAddress: z.string().max(255).optional().nullable(),
});

const linkTeamSchema = z.object({
  privyId: z.string().min(1).max(255),
  teamId: z.number().int().positive(),
});

const promptCheckSchema = z.object({
  privyId: z.string().min(1).max(255),
});

const usernameSchema = z.object({
  privyId: z.string().min(1).max(255),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, "Username must contain only letters, numbers, and underscores"),
});

const twitterSchema = z.object({
  privyId: z.string().min(1).max(255),
  twitterHandle: z.string().max(50).regex(/^@?[a-zA-Z0-9_]+$/, "Invalid Twitter handle").nullable(),
});

export function registerAuthRoutes(app: Express): void {
  app.post("/api/user/profile", async (req, res) => {
    try {
      const parsed = profileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0]?.message || "Invalid input" });
      }

      const { privyId, email, walletAddress } = parsed.data;
      const user = await authStorage.upsertUserByPrivyId(privyId, { email, walletAddress });

      res.json({
        id: user.id,
        privyId: user.privyId,
        email: user.email,
        walletAddress: user.walletAddress,
        teamId: user.teamId,
        promptCount: user.promptCount,
        isPremium: user.isPremium,
        firstName: user.firstName,
        username: user.username,
        twitterHandle: user.twitterHandle,
        usernameChangesLeft: user.usernameChangesLeft,
        createdAt: user.createdAt,
      });
    } catch (error) {
      console.error("Profile error:", error);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post("/api/user/link-team", async (req, res) => {
    try {
      const parsed = linkTeamSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0]?.message || "Invalid input" });
      }

      const { privyId, teamId } = parsed.data;

      const existing = await authStorage.getUserByPrivyId(privyId);
      if (!existing) {
        return res.status(404).json({ message: "User not found. Please sign in first." });
      }

      const user = await authStorage.linkTeam(privyId, teamId);
      res.json({
        teamId: user?.teamId,
        message: "Team linked successfully",
      });
    } catch (error) {
      console.error("Link team error:", error);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post("/api/user/prompt-check", async (req, res) => {
    try {
      const parsed = promptCheckSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input" });
      }

      const status = await authStorage.getPromptStatus(parsed.data.privyId);
      if (!status) {
        return res.status(404).json({ message: "User not found" });
      }

      const canPrompt = status.isPremium || status.promptCount < FREE_PROMPT_LIMIT;
      const remaining = status.isPremium ? -1 : Math.max(0, FREE_PROMPT_LIMIT - status.promptCount);

      res.json({
        canPrompt,
        promptCount: status.promptCount,
        remaining,
        isPremium: status.isPremium,
        limit: FREE_PROMPT_LIMIT,
      });
    } catch (error) {
      console.error("Prompt check error:", error);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post("/api/user/prompt-increment", async (req, res) => {
    try {
      const parsed = promptCheckSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input" });
      }

      const status = await authStorage.getPromptStatus(parsed.data.privyId);
      if (!status) {
        return res.status(404).json({ message: "User not found" });
      }

      if (!status.isPremium && status.promptCount >= FREE_PROMPT_LIMIT) {
        return res.status(403).json({
          message: "Free prompt limit reached. Upgrade to premium for unlimited access.",
          promptCount: status.promptCount,
          limit: FREE_PROMPT_LIMIT,
        });
      }

      const updated = await authStorage.incrementPromptCount(parsed.data.privyId);
      const remaining = updated?.isPremium ? -1 : Math.max(0, FREE_PROMPT_LIMIT - (updated?.promptCount || 0));

      res.json({
        promptCount: updated?.promptCount,
        remaining,
        isPremium: updated?.isPremium,
        limit: FREE_PROMPT_LIMIT,
      });
    } catch (error) {
      console.error("Prompt increment error:", error);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post("/api/user/username", async (req, res) => {
    try {
      const parsed = usernameSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0]?.message || "Invalid input" });
      }

      const { privyId, username } = parsed.data;
      const existing = await authStorage.getUserByPrivyId(privyId);
      if (!existing) {
        return res.status(404).json({ message: "User not found" });
      }
      if (existing.usernameChangesLeft <= 0) {
        return res.status(403).json({ message: "No username changes remaining" });
      }

      const isTaken = await authStorage.isUsernameTaken(username, privyId);
      if (isTaken) {
        return res.status(409).json({ message: "Username is already taken" });
      }

      const updated = await authStorage.updateUsername(privyId, username);
      if (!updated) {
        return res.status(500).json({ message: "Failed to update username" });
      }

      res.json({
        username: updated.username,
        usernameChangesLeft: updated.usernameChangesLeft,
      });
    } catch (error) {
      console.error("Username update error:", error);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post("/api/user/twitter", async (req, res) => {
    try {
      const parsed = twitterSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0]?.message || "Invalid input" });
      }

      const { privyId, twitterHandle } = parsed.data;
      const handle = twitterHandle ? twitterHandle.replace(/^@/, "") : null;
      const updated = await authStorage.updateTwitterHandle(privyId, handle);

      if (!updated) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({ twitterHandle: updated.twitterHandle });
    } catch (error) {
      console.error("Twitter update error:", error);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get("/api/user/settings/:privyId", async (req, res) => {
    try {
      const privyId = req.params.privyId;
      if (!privyId) {
        return res.status(400).json({ message: "Missing privyId" });
      }

      const user = await authStorage.getUserByPrivyId(privyId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({
        id: user.id,
        email: user.email,
        walletAddress: user.walletAddress,
        teamId: user.teamId,
        username: user.username,
        twitterHandle: user.twitterHandle,
        usernameChangesLeft: user.usernameChangesLeft,
        isPremium: user.isPremium,
        promptCount: user.promptCount,
        createdAt: user.createdAt,
      });
    } catch (error) {
      console.error("Settings fetch error:", error);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });
}
