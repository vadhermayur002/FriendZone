/**
 * TOURNAMENT MANAGER
 * Manages multi-game tournaments with round-based scoring
 * 
 * Tournament Flow:
 * 1. Init tournament with game sequence and players
 * 2. Play games in rounds (1 game per round)
 * 3. Track points (Win = 1, Draw = 0.5, Loss = 0)
 * 4. Determine overall winner when all rounds complete
 */

const crypto = require('crypto');

class TournamentManager {
  /**
   * Create a new tournament
   * @param {Array} players - [player1Id, player2Id]
   * @param {Array} gameSequence - ["tictactoe", "rockpaperscissors", "dicegame"]
   * @returns {Object} tournament object
   */
  static createTournament(players, gameSequence = ["tictactoe", "rockpaperscissors", "dicegame"]) {
    const tournamentId = crypto.randomUUID();
    
    return {
      tournamentId,
      players,
      gameSequence,
      currentRound: 0, // 0-indexed
      totalRounds: gameSequence.length,
      
      // Track scores: { player1Id: points, player2Id: points }
      scores: {
        [players[0]]: 0,
        [players[1]]: 0
      },
      
      // Track round results
      roundResults: [],
      
      // Current game in progress
      currentGame: null,
      
      status: "preparing", // preparing | playing | finished
      winner: null,
      
      createdAt: new Date(),
      startedAt: null,
      endedAt: null
    };
  }

  /**
   * Start next round (initialize next game in sequence)
   */
  static startNextRound(tournament, GameManager) {
    if (tournament.status !== "preparing" && tournament.status !== "playing") {
      return { error: "Tournament not in playable state" };
    }

    if (tournament.currentRound >= tournament.totalRounds) {
      return { error: "All rounds completed" };
    }

    const gameType = tournament.gameSequence[tournament.currentRound];
    const gameId = crypto.randomUUID();
    
    const game = GameManager.initializeGame(gameId, gameType, tournament.players);
    
    tournament.status = "playing";
    tournament.currentGame = {
      ...game,
      round: tournament.currentRound + 1,
      roundIndex: tournament.currentRound
    };
    
    if (!tournament.startedAt) {
      tournament.startedAt = new Date();
    }

    return { success: true, game: tournament.currentGame };
  }

  /**
   * Record game result and update tournament scores
   */
  static recordGameResult(tournament, game) {
    if (!game.winner) {
      return { error: "Game has no winner" };
    }

    const [player1, player2] = tournament.players;
    
    // Award points
    if (game.winner === "DRAW") {
      tournament.scores[player1] += 0.5;
      tournament.scores[player2] += 0.5;
    } else if (String(game.winner) === String(player1)) {
      tournament.scores[player1] += 1;
    } else {
      tournament.scores[player2] += 1;
    }

    // Store result
    tournament.roundResults.push({
      round: tournament.currentRound + 1,
      gameType: game.gameType,
      winner: game.winner,
      players: game.players,
      points: {
        [player1]: game.winner === "DRAW" ? 0.5 : (String(game.winner) === String(player1) ? 1 : 0),
        [player2]: game.winner === "DRAW" ? 0.5 : (String(game.winner) === String(player2) ? 1 : 0)
      }
    });

    tournament.currentRound++;
    tournament.currentGame = null;

    return { success: true, roundResults: tournament.roundResults };
  }

  /**
   * Check if tournament is finished and determine winner
   */
  static finalizeTournament(tournament) {
    if (tournament.currentRound < tournament.totalRounds) {
      return { finished: false };
    }

    const [player1, player2] = tournament.players;
    const score1 = tournament.scores[player1];
    const score2 = tournament.scores[player2];

    if (score1 > score2) {
      tournament.winner = player1;
    } else if (score2 > score1) {
      tournament.winner = player2;
    } else {
      tournament.winner = "DRAW";
    }

    tournament.status = "finished";
    tournament.endedAt = new Date();

    return {
      finished: true,
      winner: tournament.winner,
      scores: tournament.scores,
      finalResults: tournament.roundResults
    };
  }

  /**
   * Get tournament state for broadcast
   */
  static getTournamentState(tournament) {
    return {
      tournamentId: tournament.tournamentId,
      players: tournament.players,
      currentRound: tournament.currentRound,
      totalRounds: tournament.totalRounds,
      gameSequence: tournament.gameSequence,
      scores: tournament.scores,
      roundResults: tournament.roundResults,
      status: tournament.status,
      winner: tournament.winner,
      currentGameType: tournament.currentGame ? tournament.currentGame.gameType : null
    };
  }

  /**
   * Get detailed tournament info for scoreboard
   */
  static getTournamentDetails(tournament) {
    return {
      tournamentId: tournament.tournamentId,
      players: tournament.players,
      scores: tournament.scores,
      roundResults: tournament.roundResults.map(r => ({
        round: r.round,
        gameType: r.gameType,
        winner: r.winner,
        points: r.points
      })),
      status: tournament.status,
      winner: tournament.winner,
      progress: `${tournament.currentRound}/${tournament.totalRounds}`,
      createdAt: tournament.createdAt,
      startedAt: tournament.startedAt,
      endedAt: tournament.endedAt
    };
  }
}

module.exports = TournamentManager;
