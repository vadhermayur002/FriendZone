/**
 * DICE GAME (NUMBER GUESS) MODULE
 * Players take turns rolling dice
 * First to reach target score wins
 */

function rollDice() {
  return Math.floor(Math.random() * 6) + 1;
}

module.exports = {
  name: "dicegame",
  displayName: "Dice Game",
  icon: "🎲",
  
  initializeGame(players) {
    const starter = players[Math.random() > 0.5 ? 0 : 1];
    return {
      players,
      state: {
        currentPlayer: starter,
        scores: [0, 0],      // [player1Score, player2Score]
        lastRoll: null,
        targetScore: 20
      },
      status: "playing",
      winner: null
    };
  },

  handleMove(game, mongoId, moveData) {
    const { action } = moveData;
    
    if (game.status !== "playing") return { error: "Game not playing" };
    if (String(game.state.currentPlayer) !== String(mongoId)) {
      return { error: "Not your turn" };
    }
    if (action !== "roll") {
      return { error: "Invalid action" };
    }

    const roll = rollDice();
    const playerIndex = String(game.players[0]) === String(mongoId) ? 0 : 1;
    game.state.scores[playerIndex] += roll;
    game.state.lastRoll = roll;

    // Check win condition
    if (game.state.scores[playerIndex] >= game.state.targetScore) {
      game.status = "finished";
      game.winner = game.players[playerIndex];
    } else {
      // Switch turn
      game.state.currentPlayer = game.players[1 - playerIndex];
    }

    return { success: true, game };
  },

  resetGame(game) {
    const starter = game.players[Math.random() > 0.5 ? 0 : 1];
    game.state.currentPlayer = starter;
    game.state.scores = [0, 0];
    game.state.lastRoll = null;
    game.status = "playing";
    game.winner = null;
    return game;
  },

  getGameState(game) {
    return {
      gameId: game.gameId,
      gameType: game.gameType,
      players: game.players,
      currentPlayer: game.state.currentPlayer,
      scores: game.state.scores,
      lastRoll: game.state.lastRoll,
      targetScore: game.state.targetScore,
      status: game.status,
      winner: game.winner
    };
  }
};
