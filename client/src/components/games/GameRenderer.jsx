import React from "react";
import TicTacToe from "./TicTacToe";
import RockPaperScissors from "./RockPaperScissors";
import DiceGame from "./DiceGame";

/**
 * GAME RENDERER
 * Dynamically renders the correct game component based on gameType
 */
export default function GameRenderer({
  game,
  myId,
  playerNames,
  onMove,
  onPlayAgain,
  onExitGame,
  onShareGame
}) {
  if (!game) return null;

  const gameType = game.gameType;

  switch (gameType) {
    case "tictactoe":
      return (
        <TicTacToe
          game={game}
          myId={myId}
          playerNames={playerNames}
          onMove={(index) => onMove && onMove(index)}
          onPlayAgain={onPlayAgain}
          onExitGame={onExitGame}
          onShareGame={onShareGame}
        />
      );

    case "rockpaperscissors":
      return (
        <RockPaperScissors
          game={game}
          myId={myId}
          playerNames={playerNames}
          onMove={(move) => onMove && onMove(move)}
          onPlayAgain={onPlayAgain}
          onExitGame={onExitGame}
          onShareGame={onShareGame}
        />
      );

    case "dicegame":
      return (
        <DiceGame
          game={game}
          myId={myId}
          playerNames={playerNames}
          onMove={(action) => onMove && onMove(action)}
          onPlayAgain={onPlayAgain}
          onExitGame={onExitGame}
          onShareGame={onShareGame}
        />
      );

    default:
      return <div style={{ padding: "20px", textAlign: "center" }}>Unknown game type: {gameType}</div>;
  }
}
