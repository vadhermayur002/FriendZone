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
  onShareGame,
  tournamentInfo
}) {
  if (!game) return null;

  const gameType = game.gameType;

  // Render tournament header if in tournament mode
  const tournamentHeader = tournamentInfo && (
    <div style={{
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: '#fff',
      padding: '12px 20px',
      textAlign: 'center',
      fontWeight: '600',
      fontSize: '14px',
      borderRadius: '8px 8px 0 0',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
    }}>
      🏆 Tournament - Round {tournamentInfo.currentRound} of {tournamentInfo.totalRounds}
    </div>
  );

  switch (gameType) {
    case "tictactoe":
      return (
        <div>
          {tournamentHeader}
          <TicTacToe
            game={game}
            myId={myId}
            playerNames={playerNames}
            onMove={(index) => onMove && onMove(index)}
            onPlayAgain={onPlayAgain}
            onExitGame={onExitGame}
            onShareGame={onShareGame}
          />
        </div>
      );

    case "rockpaperscissors":
      return (
        <div>
          {tournamentHeader}
          <RockPaperScissors
            game={game}
            myId={myId}
            playerNames={playerNames}
            onMove={(move) => onMove && onMove(move)}
            onPlayAgain={onPlayAgain}
            onExitGame={onExitGame}
            onShareGame={onShareGame}
          />
        </div>
      );

    case "dicegame":
      return (
        <div>
          {tournamentHeader}
          <DiceGame
            game={game}
            myId={myId}
            playerNames={playerNames}
            onMove={(action) => onMove && onMove(action)}
            onPlayAgain={onPlayAgain}
            onExitGame={onExitGame}
            onShareGame={onShareGame}
          />
        </div>
      );

    default:
      return <div style={{ padding: "20px", textAlign: "center" }}>Unknown game type: {gameType}</div>;
  }
}
