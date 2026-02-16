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
}
