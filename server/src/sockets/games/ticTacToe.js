/**
 * TIC-TAC-TOE GAME MODULE
 * Extracted logic from existing game system
 * Handles 3x3 board, X/O symbols, win/draw detection
 */

function createEmptyBoard() {
  return ["", "", "", "", "", "", "", "", ""];
}

function symbolFor(game, playerId) {
  if (!game.players || game.players.length < 2) return null;
  return String(game.players[0]) === String(playerId) ? "X" : "O";
}

const winningLines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

function evaluateBoard(board) {
  for (const [a, b, c] of winningLines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  if (board.every((c) => c)) return "DRAW";
  return null;
}

module.exports = {
  name: "tictactoe",
  displayName: "Tic Tac Toe",
  icon: "🎮",
  
  initializeGame(players) {
    return {
      players,
      state: {
        board: createEmptyBoard(),
        turn: players[Math.random() > 0.5 ? 0 : 1]
      },
      status: "playing",
      winner: null
    };
  },

  handleMove(game, mongoId, moveData) {
    const { index } = moveData;
    
    if (game.status !== "playing") return { error: "Game not playing" };
    if (typeof index !== "number" || index < 0 || index > 8) {
      return { error: "Invalid move" };
    }
    if (String(game.state.turn) !== String(mongoId)) {
      return { error: "Not your turn" };
    }
    if (game.state.board[index]) {
      return { error: "Cell already taken" };
    }

    const symbol = symbolFor(game, mongoId);
    game.state.board[index] = symbol;

    const outcome = evaluateBoard(game.state.board);
    if (outcome) {
      game.status = "finished";
      game.winner = outcome === "DRAW" ? "DRAW" : (outcome === "X" ? game.players[0] : game.players[1]);
    } else {
      game.state.turn = game.players.find((p) => String(p) !== String(mongoId));
    }

    return { success: true, game };
  },

  resetGame(game) {
    game.state.board = createEmptyBoard();
    game.status = "playing";
    game.winner = null;
    game.state.turn = game.state.turn === game.players[0] ? game.players[1] : game.players[0];
    return game;
  },

  getGameState(game) {
    return {
      gameId: game.gameId,
      gameType: game.gameType,
      players: game.players,
      board: game.state.board,
      turn: game.state.turn,
      status: game.status,
      winner: game.winner
    };
  }
};
