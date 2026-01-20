/**
 * ROCK PAPER SCISSORS GAME MODULE
 * Players reveal moves simultaneously
 * Best of 3 rounds
 */

const MOVES = {
  ROCK: "rock",
  PAPER: "paper",
  SCISSORS: "scissors"
};

const VALID_MOVES = Object.values(MOVES);

function determineWinner(move1, move2) {
  if (move1 === move2) return "draw";
  
  if (move1 === MOVES.ROCK && move2 === MOVES.SCISSORS) return "p1";
  if (move1 === MOVES.PAPER && move2 === MOVES.ROCK) return "p1";
  if (move1 === MOVES.SCISSORS && move2 === MOVES.PAPER) return "p1";
  
  return "p2";
}

module.exports = {
  name: "rockpaperscissors",
  displayName: "Rock Paper Scissors",
  icon: "✋",
  
  initializeGame(players) {
    return {
      players,
      state: {
        round: 1,
        maxRounds: 3,
        moves: [null, null],  // [player1Move, player2Move]
        roundWinner: null,
        scores: [0, 0]        // [player1Wins, player2Wins]
      },
      status: "playing",
      winner: null
    };
  },

  handleMove(game, mongoId, moveData) {
    const { move } = moveData;
    
    if (game.status !== "playing") return { error: "Game not playing" };
    if (!VALID_MOVES.includes(move)) {
      return { error: "Invalid move" };
    }

    const playerIndex = String(game.players[0]) === String(mongoId) ? 0 : 1;
    
    // If other player hasn't moved yet, just store this move
    if (game.state.moves[1 - playerIndex] === null) {
      game.state.moves[playerIndex] = move;
      return { success: true, game, waiting: true };
    }

    // Both players have moved - evaluate
    game.state.moves[playerIndex] = move;
    const winner = determineWinner(game.state.moves[0], game.state.moves[1]);
    
    if (winner !== "draw") {
      const winnerIndex = winner === "p1" ? 0 : 1;
      game.state.scores[winnerIndex]++;
      game.state.roundWinner = game.players[winnerIndex];
    }

    // Check if match is over
    const maxWins = Math.ceil(game.state.maxRounds / 2);
    if (game.state.scores[0] >= maxWins || game.state.scores[1] >= maxWins) {
      game.status = "finished";
      game.winner = game.state.scores[0] > game.state.scores[1] 
        ? game.players[0] 
        : game.players[1];
    } else {
      // Next round
      game.state.round++;
      game.state.moves = [null, null];
      game.state.roundWinner = null;
    }

    return { success: true, game };
  },

  resetGame(game) {
    game.state.round = 1;
    game.state.moves = [null, null];
    game.state.roundWinner = null;
    game.state.scores = [0, 0];
    game.status = "playing";
    game.winner = null;
    return game;
  },

  getGameState(game) {
    return {
      gameId: game.gameId,
      gameType: game.gameType,
      players: game.players,
      round: game.state.round,
      maxRounds: game.state.maxRounds,
      moves: game.state.moves,
      roundWinner: game.state.roundWinner,
      scores: game.state.scores,
      status: game.status,
      winner: game.winner
    };
  }
};
