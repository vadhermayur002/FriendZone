const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const GameManager = require("../sockets/games/gameManager");
const StatsService = require("../services/statsService");

/**
 * GAME ROUTES
 * Endpoints for game management, stats, and leaderboards
 */

/* ================= AUTH MIDDLEWARE ================= */
function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "No token" });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

/* ================= GET AVAILABLE GAMES ================= */
router.get("/available", (req, res) => {
  try {
    const games = GameManager.getAvailableGames();
    res.json(games);
  } catch (err) {
    console.error("Error fetching available games:", err);
    res.status(500).json({ error: "Failed to fetch games" });
  }
});

/* ================= GET USER STATS ================= */
router.get("/stats", auth, async (req, res) => {
  try {
    const stats = await StatsService.getUserScoreboard(req.user.id);
    res.json(stats || {});
  } catch (err) {
    console.error("Error fetching stats:", err);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

/* ================= GET LEADERBOARD (GLOBAL) ================= */
router.get("/leaderboard", async (req, res) => {
  try {
    const { gameType, limit = 10 } = req.query;
    const leaderboard = await StatsService.getLeaderboard(gameType, parseInt(limit));
    res.json(leaderboard);
  } catch (err) {
    console.error("Error fetching leaderboard:", err);
    res.status(500).json({ error: "Failed to fetch leaderboard" });
  }
});

/* ================= GET HEAD-TO-HEAD STATS ================= */
router.get("/headtohead/:opponentId", auth, async (req, res) => {
  try {
    const stats = await StatsService.getHeadToHead(req.user.id, req.params.opponentId);
    res.json(stats);
  } catch (err) {
    console.error("Error fetching head-to-head stats:", err);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

module.exports = router;
