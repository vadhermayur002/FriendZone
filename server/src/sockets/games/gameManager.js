/**
 * GAME MANAGER
 * Routes game selection and initialization
 * Supports multiple game types
 */

const ticTacToe = require("./ticTacToe");
const rockPaperScissors = require("./rockPaperScissors");
const diceGame = require("./diceGame");

const GAMES = {
  [ticTacToe.name]: ticTacToe,
  [rockPaperScissors.name]: rockPaperScissors,
  [diceGame.name]: diceGame
};

const DEFAULT_GAME = "tictactoe";

class GameManager {
  /**
   * Get available games
   */
  static getAvailableGames() {
    return Object.values(GAMES).map(game => ({
      name: game.name,
      displayName: game.displayName,
      icon: game.icon
    }));
  }

  /**
   * Get game module by name
   */
  static getGameModule(gameType) {
    return GAMES[gameType] || GAMES[DEFAULT_GAME];
  }

  /**
   * Initialize a new game
   */
  static initializeGame(gameId, gameType, players) {
    const gameModule = this.getGameModule(gameType);
    const gameState = gameModule.initializeGame(players);
    
    return {
      gameId,
      gameType: gameModule.name,
      ...gameState,
      playAgainRequests: new Set()
    };
  }

  /**
   * Handle a move in the game
   */
  static handleMove(game, mongoId, moveData) {
    const gameModule = this.getGameModule(game.gameType);
    return gameModule.handleMove(game, mongoId, moveData);
  }

  /**
   * Reset game for play again
   */
  static resetGame(game) {
    const gameModule = this.getGameModule(game.gameType);
    return gameModule.resetGame(game);
  }

  /**
   * Get game state for broadcasting
   */
  static getGameState(game) {
    const gameModule = this.getGameModule(game.gameType);
    return gameModule.getGameState(game);
  }

  /**
   * Validate game type
   */
  static isValidGameType(gameType) {
    return !!GAMES[gameType];
  }
}

module.exports = GameManager;
