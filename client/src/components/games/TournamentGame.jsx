import React from "react";
import TicTacToe from "./TicTacToe";
import RockPaperScissors from "./RockPaperScissors";
import DiceGame from "./DiceGame";

/**
 * TOURNAMENT GAME WRAPPER
 * Wraps individual games for tournament mode
 * Handles tournament-specific logic and UI
 */
export default function TournamentGame({
  tournament,
  currentGame,
  myId,
  playerNames,
  onMove,
  onNextRound,
  onExitTournament
}) {
  if (!tournament || !currentGame) {
    return (
      <div className="tournament-game-container">
        <div className="tournament-loading">Loading tournament game...</div>
      </div>
    );
  }

  const gameType = currentGame.gameType || tournament.currentGameType;
  const roundNumber = tournament.currentRound;
  const totalRounds = tournament.totalRounds;

  // Tournament progress indicator
  const TournamentHeader = () => (
    <div className="tournament-header">
      <div className="tournament-badge">🏆 TOURNAMENT</div>
      <div className="tournament-info">
        <span className="tournament-round">
          Round {roundNumber} of {totalRounds}
        </span>
        <div className="tournament-scores">
          {tournament.players.map((playerId) => {
            const name = playerNames[playerId] || `Player ${playerId}`;
            const score = tournament.scores[playerId] || 0;
            return (
              <span key={playerId} className="tournament-player-score">
                {name}: {score}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );

  // Game status for tournament
  const isGameFinished = currentGame.status === "finished";

  // Render appropriate game based on type
  const renderGame = () => {
    const commonProps = {
      game: currentGame,
      myId,
      playerNames,
      onMove,
      onExitGame: onExitTournament
    };

    switch (gameType) {
      case "tictactoe":
        return (
          <TicTacToe
            {...commonProps}
            onPlayAgain={() => {}} // Disabled in tournament
            onShareGame={() => {}} // Disabled in tournament
          />
        );

      case "rockpaperscissors":
        return (
          <RockPaperScissors
            {...commonProps}
            onPlayAgain={() => {}} // Disabled in tournament
            onShareGame={() => {}} // Disabled in tournament
          />
        );

      case "dicegame":
        return (
          <DiceGame
            {...commonProps}
            onPlayAgain={() => {}} // Disabled in tournament
            onShareGame={() => {}} // Disabled in tournament
          />
        );

      default:
        return <div className="tournament-error">Unknown game type: {gameType}</div>;
    }
  };

  // Tournament footer actions
  const TournamentFooter = () => {
    if (!isGameFinished) return null;

    const isLastRound = roundNumber >= totalRounds;

    return (
      <div className="tournament-footer">
        {isLastRound ? (
          <>
            <div className="tournament-complete">
              <h3>🎉 Tournament Complete!</h3>
              <p>Check the scoreboard for final results</p>
            </div>
            <button className="tournament-btn exit" onClick={onExitTournament}>
              View Final Results
            </button>
          </>
        ) : (
          <>
            <div className="tournament-next">
              <p>Round {roundNumber} complete!</p>
              <p>Ready for Round {roundNumber + 1}?</p>
            </div>
            <button className="tournament-btn next" onClick={onNextRound}>
              Continue to Next Round →
            </button>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="tournament-game-wrapper">
      <TournamentHeader />
      <div className="tournament-game-content">
        {renderGame()}
      </div>
      <TournamentFooter />
    </div>
  );
}
