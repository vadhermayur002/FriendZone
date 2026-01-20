/**
 * TOURNAMENT UTILITIES
 * Helper functions for tournament management
 */

/**
 * Game type configurations
 */
export const GAME_TYPES = {
  tictactoe: {
    name: "Tic Tac Toe",
    icon: "🎮",
    minPlayers: 2,
    maxPlayers: 2,
    pointsToWin: 3,
    pointsForDraw: 1
  },
  rockpaperscissors: {
    name: "Rock Paper Scissors",
    icon: "✋",
    minPlayers: 2,
    maxPlayers: 2,
    pointsToWin: 3,
    pointsForDraw: 1
  },
  dicegame: {
    name: "Dice Game",
    icon: "🎲",
    minPlayers: 2,
    maxPlayers: 2,
    pointsToWin: 3,
    pointsForDraw: 1
  }
};

/**
 * Get game configuration
 */
export function getGameConfig(gameType) {
  return GAME_TYPES[gameType] || null;
}

/**
 * Calculate tournament winner
 */
export function calculateTournamentWinner(scores, players) {
  if (!scores || !players || players.length < 2) {
    return null;
  }

  const [player1, player2] = players;
  const score1 = scores[player1] || 0;
  const score2 = scores[player2] || 0;

  if (score1 > score2) return player1;
  if (score2 > score1) return player2;
  return "DRAW";
}

/**
 * Get tournament progress percentage
 */
export function getTournamentProgress(currentRound, totalRounds) {
  if (!totalRounds || totalRounds === 0) return 0;
  return Math.round((currentRound / totalRounds) * 100);
}

/**
 * Format tournament status text
 */
export function formatTournamentStatus(tournament) {
  if (!tournament) return "Unknown";

  switch (tournament.status) {
    case "waiting":
      return "Waiting for players...";
    case "ready":
      return "Ready to start!";
    case "playing":
      return `Round ${tournament.currentRound} in progress`;
    case "finished":
      return "Tournament complete!";
    default:
      return tournament.status;
  }
}

/**
 * Get next game in sequence
 */
export function getNextGameType(tournament) {
  if (!tournament || !tournament.gameSequence) return null;
  
  const nextRound = tournament.currentRound + 1;
  if (nextRound > tournament.totalRounds) return null;
  
  return tournament.gameSequence[nextRound - 1];
}

/**
 * Validate tournament structure
 */
export function validateTournament(tournament) {
  if (!tournament) return { valid: false, error: "No tournament data" };
  
  if (!tournament.players || tournament.players.length !== 2) {
    return { valid: false, error: "Invalid number of players" };
  }
  
  if (!tournament.gameSequence || tournament.gameSequence.length === 0) {
    return { valid: false, error: "No games in sequence" };
  }
  
  if (tournament.currentRound < 1 || tournament.currentRound > tournament.totalRounds) {
    return { valid: false, error: "Invalid round number" };
  }
  
  return { valid: true };
}

/**
 * Get round results summary
 */
export function getRoundResultsSummary(tournament) {
  if (!tournament || !tournament.roundResults) {
    return [];
  }

  return tournament.roundResults.map((result, index) => {
    const roundNum = index + 1;
    const gameConfig = getGameConfig(result.gameType);
    
    return {
      round: roundNum,
      gameType: result.gameType,
      gameName: gameConfig?.name || result.gameType,
      gameIcon: gameConfig?.icon || "🎮",
      winner: result.winner,
      points: result.points,
      timestamp: result.timestamp
    };
  });
}

/**
 * Calculate remaining rounds
 */
export function getRemainingRounds(tournament) {
  if (!tournament) return 0;
  return Math.max(0, tournament.totalRounds - tournament.currentRound);
}

/**
 * Check if tournament is tied
 */
export function isTournamentTied(tournament) {
  if (!tournament || !tournament.players || !tournament.scores) {
    return false;
  }

  const [player1, player2] = tournament.players;
  return tournament.scores[player1] === tournament.scores[player2];
}

/**
 * Get tournament leader
 */
export function getTournamentLeader(tournament) {
  if (!tournament || !tournament.players || !tournament.scores) {
    return null;
  }

  const [player1, player2] = tournament.players;
  const score1 = tournament.scores[player1] || 0;
  const score2 = tournament.scores[player2] || 0;

  if (score1 === score2) return null; // Tied
  return score1 > score2 ? player1 : player2;
}

/**
 * Format score display
 */
export function formatScoreDisplay(score) {
  return `${score} ${score === 1 ? "point" : "points"}`;
}

/**
 * Get tournament statistics
 */
export function getTournamentStats(tournament) {
  if (!tournament || !tournament.roundResults) {
    return {
      gamesPlayed: 0,
      draws: 0,
      totalPoints: 0
    };
  }

  const draws = tournament.roundResults.filter(r => r.winner === "DRAW").length;
  const [player1, player2] = tournament.players;
  const totalPoints = (tournament.scores[player1] || 0) + (tournament.scores[player2] || 0);

  return {
    gamesPlayed: tournament.roundResults.length,
    draws,
    totalPoints,
    completionRate: (tournament.currentRound / tournament.totalRounds) * 100
  };
}

export default {
  GAME_TYPES,
  getGameConfig,
  calculateTournamentWinner,
  getTournamentProgress,
  formatTournamentStatus,
  getNextGameType,
  validateTournament,
  getRoundResultsSummary,
  getRemainingRounds,
  isTournamentTied,
  getTournamentLeader,
  formatScoreDisplay,
  getTournamentStats
};
