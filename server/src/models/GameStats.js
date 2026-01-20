const mongoose = require("mongoose");

/**
 * GAME STATS MODEL
 * Tracks per-user game statistics
 * Supports multiple game types
 */

const gameStatsSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },

    totalGames: {
      type: Number,
      default: 0
    },

    totalWins: {
      type: Number,
      default: 0
    },

    totalLosses: {
      type: Number,
      default: 0
    },

    totalDraws: {
      type: Number,
      default: 0
    },

    // Per-game-type stats
    gameTypes: {
      tictactoe: {
        wins: { type: Number, default: 0 },
        losses: { type: Number, default: 0 },
        draws: { type: Number, default: 0 }
      },
      rockpaperscissors: {
        wins: { type: Number, default: 0 },
        losses: { type: Number, default: 0 },
        draws: { type: Number, default: 0 }
      },
      dicegame: {
        wins: { type: Number, default: 0 },
        losses: { type: Number, default: 0 },
        draws: { type: Number, default: 0 }
      }
    },

    winRate: {
      type: Number,
      default: 0,
      decimal: true
    },

    lastGameDate: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

/**
 * Calculate and update win rate
 */
gameStatsSchema.methods.updateWinRate = function () {
  if (this.totalGames > 0) {
    this.winRate = (this.totalWins / this.totalGames * 100).toFixed(2);
  } else {
    this.winRate = 0;
  }
  return this.save();
};

/**
 * Record a game result
 */
gameStatsSchema.methods.recordGameResult = function (gameType, result) {
  // result: "win" | "loss" | "draw"
  
  this.totalGames++;
  
  if (result === "win") {
    this.totalWins++;
    this.gameTypes[gameType].wins++;
  } else if (result === "loss") {
    this.totalLosses++;
    this.gameTypes[gameType].losses++;
  } else if (result === "draw") {
    this.totalDraws++;
    this.gameTypes[gameType].draws++;
  }

  this.lastGameDate = new Date();
  return this.updateWinRate();
};

module.exports = mongoose.model("GameStats", gameStatsSchema);
