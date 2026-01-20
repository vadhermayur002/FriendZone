/**
 * STATS SERVICE
 * Handles game statistics tracking and scoreboard
 */

const GameStats = require("../models/GameStats");

class StatsService {
  /**
   * Get or create stats for a user
   */
  static async getOrCreateStats(userId) {
    try {
      let stats = await GameStats.findOne({ user: userId });
      
      if (!stats) {
        stats = new GameStats({ user: userId });
        await stats.save();
      }
      
      return stats;
    } catch (err) {
      console.error("Error getting stats:", err);
      return null;
    }
  }

  /**
   * Record a game result
   */
  static async recordGameResult(player1Id, player2Id, gameType, winnerId) {
    try {
      let result;
      
      // Determine result for each player
      if (winnerId === "DRAW") {
        await Promise.all([
          this.getOrCreateStats(player1Id).then(stats => 
            stats && stats.recordGameResult(gameType, "draw")
          ),
          this.getOrCreateStats(player2Id).then(stats => 
            stats && stats.recordGameResult(gameType, "draw")
          )
        ]);
        result = "draw";
      } else {
        const player1Stats = await this.getOrCreateStats(player1Id);
        const player2Stats = await this.getOrCreateStats(player2Id);
        
        if (String(winnerId) === String(player1Id)) {
          if (player1Stats) await player1Stats.recordGameResult(gameType, "win");
          if (player2Stats) await player2Stats.recordGameResult(gameType, "loss");
        } else {
          if (player1Stats) await player1Stats.recordGameResult(gameType, "loss");
          if (player2Stats) await player2Stats.recordGameResult(gameType, "win");
        }
        result = "win";
      }
      
      console.log(`✅ Game recorded: ${gameType} - Winner: ${winnerId}`);
      return result;
    } catch (err) {
      console.error("Error recording game result:", err);
      return null;
    }
  }

  /**
   * Get user scoreboard
   */
  static async getUserScoreboard(userId) {
    try {
      const stats = await this.getOrCreateStats(userId);
      
      if (!stats) return null;
      
      return {
        user: userId,
        totalGames: stats.totalGames,
        totalWins: stats.totalWins,
        totalLosses: stats.totalLosses,
        totalDraws: stats.totalDraws,
        winRate: stats.winRate,
        gameTypes: stats.gameTypes,
        lastGameDate: stats.lastGameDate
      };
    } catch (err) {
      console.error("Error getting scoreboard:", err);
      return null;
    }
  }

  /**
   * Get leaderboard for a specific game type
   */
  static async getLeaderboard(gameType = null, limit = 10) {
    try {
      const query = { totalGames: { $gt: 0 } };
      
      const stats = await GameStats.find(query)
        .sort({ totalWins: -1 })
        .limit(limit)
        .populate("user", "fullName username profilePic")
        .lean();
      
      if (!stats.length) return [];
      
      // If gameType specified, filter
      if (gameType) {
        return stats
          .filter(s => s.gameTypes[gameType] && 
            (s.gameTypes[gameType].wins > 0 || 
             s.gameTypes[gameType].losses > 0 || 
             s.gameTypes[gameType].draws > 0))
          .map(s => ({
            user: s.user,
            totalWins: s.totalWins,
            totalLosses: s.totalLosses,
            totalDraws: s.totalDraws,
            winRate: s.winRate,
            gameTypeStats: s.gameTypes[gameType]
          }));
      }
      
      return stats.map(s => ({
        user: s.user,
        totalWins: s.totalWins,
        totalLosses: s.totalLosses,
        totalDraws: s.totalDraws,
        winRate: s.winRate
      }));
    } catch (err) {
      console.error("Error getting leaderboard:", err);
      return [];
    }
  }

  /**
   * Get head-to-head stats between two users
   */
  static async getHeadToHead(userId1, userId2) {
    try {
      // This would require tracking match history
      // For now, return basic stats
      const [stats1, stats2] = await Promise.all([
        this.getUserScoreboard(userId1),
        this.getUserScoreboard(userId2)
      ]);
      
      return {
        player1: stats1,
        player2: stats2
      };
    } catch (err) {
      console.error("Error getting head-to-head stats:", err);
      return null;
    }
  }
}

module.exports = StatsService;
