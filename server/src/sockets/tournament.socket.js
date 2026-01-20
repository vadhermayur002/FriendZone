/**
 * TOURNAMENT SOCKET EVENTS
 * Handles tournament initialization, round progression, and results
 */

const crypto = require('crypto');
const TournamentManager = require('./games/tournamentManager');
const GameManager = require('./games/gameManager');
const StatsService = require('../services/statsService');

module.exports = function (io, socket, { mongoId, activeTournaments, activeGames }) {
  /**
   * TOURNAMENT INITIALIZATION
   * Initiates a tournament between two players
   */
  socket.on("tournament:request", ({ to, context }) => {
    try {
      if (!to) return;
      const payload = { from: mongoId, to, context: context || "direct", mode: "tournament" };
      io.to(to).emit("game:incoming", payload); // Reuse game:incoming for compatibility
    } catch (err) {
      console.error('tournament:request error', err);
    }
  });

  /**
   * TOURNAMENT START
   * Both players agreed to tournament - initialize and start first round
   */
  socket.on("tournament:accept", ({ from, context }) => {
    try {
      if (!from) return;

      // Create tournament with default 3-game sequence
      const tournamentId = crypto.randomUUID();
      const players = [mongoId, from];
      const gameSequence = ["tictactoe", "rockpaperscissors", "dicegame"];

      const tournament = TournamentManager.createTournament(players, gameSequence);

      // Store tournament
      activeTournaments.set(tournamentId, tournament);

      // Join both players to tournament room
      socket.join(tournamentId);
      io.to(from).socketsJoin(tournamentId);

      // Start first round
      const startResult = TournamentManager.startNextRound(tournament, GameManager);
      if (startResult.error) {
        io.to(tournamentId).emit("tournament:error", { error: startResult.error });
        return;
      }

      // Store game in activeGames
      const game = startResult.game;
      activeGames.set(game.gameId, game);

      // Broadcast tournament started
      io.to(tournamentId).emit("tournament:started", {
        ...TournamentManager.getTournamentState(tournament),
        currentGame: GameManager.getGameState(game)
      });

      console.log(`✅ Tournament started: ${tournamentId}`);
    } catch (err) {
      console.error('tournament:accept error', err);
    }
  });

  /**
   * TOURNAMENT GAME MOVE
   * Handle moves within tournament games
   */
  socket.on("tournament:gameMove", ({ tournamentId, gameId, index, move, action }) => {
    try {
      const tournament = activeTournaments.get(tournamentId);
      const game = activeGames.get(gameId);

      if (!tournament || !game) return;

      // Build move data
      const moveData = {};
      if (index !== undefined) moveData.index = index;
      if (move !== undefined) moveData.move = move;
      if (action !== undefined) moveData.action = action;

      // Execute move
      const result = GameManager.handleMove(game, mongoId, moveData);
      if (result.error) {
        console.error("Tournament move error:", result.error);
        return;
      }

      const updatedGame = result.game;
      activeGames.set(gameId, updatedGame);

      // Broadcast game state
      io.to(tournamentId).emit("tournament:gameUpdate", {
        game: GameManager.getGameState(updatedGame),
        tournament: TournamentManager.getTournamentState(tournament)
      });

      // Check if game is finished
      if (updatedGame.status === "finished") {
        console.log(`✅ Tournament game finished: Round ${tournament.currentRound + 1}`);
      }
    } catch (err) {
      console.error('tournament:gameMove error', err);
    }
  });

  /**
   * TOURNAMENT NEXT ROUND
   * Progress to next game in tournament
   */
  socket.on("tournament:nextRound", ({ tournamentId }) => {
    try {
      const tournament = activeTournaments.get(tournamentId);
      if (!tournament) return;

      // Record results from current game if it exists
      if (tournament.currentGame && tournament.currentGame.status === "finished") {
        const recordResult = TournamentManager.recordGameResult(tournament, tournament.currentGame);
        if (recordResult.error) {
          io.to(tournamentId).emit("tournament:error", { error: recordResult.error });
          return;
        }
      }

      // Check if tournament should be finalized
      const finalizeResult = TournamentManager.finalizeTournament(tournament);
      if (finalizeResult.finished) {
        activeTournaments.set(tournamentId, tournament);
        
        // Record tournament win in stats
        if (finalizeResult.winner && finalizeResult.winner !== "DRAW") {
          StatsService.recordGameResult(
            tournament.players[0],
            tournament.players[1],
            "tournament",
            finalizeResult.winner
          ).catch(err => console.error("Error recording tournament result:", err));
        }

        io.to(tournamentId).emit("tournament:finished", {
          ...TournamentManager.getTournamentState(tournament),
          details: TournamentManager.getTournamentDetails(tournament)
        });
        console.log(`✅ Tournament finished: ${tournamentId}`);
        return;
      }

      // Start next round
      const nextRoundResult = TournamentManager.startNextRound(tournament, GameManager);
      if (nextRoundResult.error) {
        io.to(tournamentId).emit("tournament:error", { error: nextRoundResult.error });
        return;
      }

      const game = nextRoundResult.game;
      activeGames.set(game.gameId, game);
      activeTournaments.set(tournamentId, tournament);

      io.to(tournamentId).emit("tournament:roundStarted", {
        ...TournamentManager.getTournamentState(tournament),
        currentGame: GameManager.getGameState(game)
      });

      console.log(`✅ Tournament round ${tournament.currentRound}/${tournament.totalRounds} started`);
    } catch (err) {
      console.error('tournament:nextRound error', err);
    }
  });

  /**
   * TOURNAMENT EXIT
   * Exit tournament and cleanup
   */
  socket.on("tournament:exit", ({ tournamentId, reason }) => {
    try {
      const tournament = activeTournaments.get(tournamentId);
      if (!tournament) return;

      // Clean up games
      if (tournament.currentGame) {
        activeGames.delete(tournament.currentGame.gameId);
      }
      tournament.roundResults.forEach(result => {
        if (result.gameId) activeGames.delete(result.gameId);
      });

      activeTournaments.delete(tournamentId);
      io.to(tournamentId).emit("tournament:ended", { by: mongoId, reason: reason || "exit" });
      io.in(tournamentId).socketsLeave(tournamentId);

      console.log(`✅ Tournament exited: ${tournamentId}`);
    } catch (err) {
      console.error('tournament:exit error', err);
    }
  });

  /**
   * GET TOURNAMENT STATE
   * Fetch current tournament state (useful for reconnects)
   */
  socket.on("tournament:getState", ({ tournamentId }) => {
    try {
      const tournament = activeTournaments.get(tournamentId);
      if (!tournament) {
        socket.emit("tournament:error", { error: "Tournament not found" });
        return;
      }

      let currentGameState = null;
      if (tournament.currentGame) {
        currentGameState = GameManager.getGameState(tournament.currentGame);
      }

      socket.emit("tournament:state", {
        tournament: TournamentManager.getTournamentState(tournament),
        currentGame: currentGameState
      });
    } catch (err) {
      console.error('tournament:getState error', err);
    }
  });
};
