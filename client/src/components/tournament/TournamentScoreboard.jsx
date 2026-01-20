import React from "react";
import "./tournamentScoreboard.css";

/**
 * TOURNAMENT SCOREBOARD COMPONENT
 * Displays tournament progress, round results, and final winner
 */
export default function TournamentScoreboard({
  tournament,
  playerNames = {},
  onNextRound,
  onExitTournament
}) {
  if (!tournament) {
    return <div className="scoreboard-empty">No tournament data</div>;
  }

  const [player1, player2] = tournament.players;
  const player1Name = playerNames[player1] || "Player 1";
  const player2Name = playerNames[player2] || "Player 2";

  const gameIcons = {
    tictactoe: "🎮",
    rockpaperscissors: "✋",
    dicegame: "🎲"
  };

  const gameNames = {
    tictactoe: "Tic Tac Toe",
    rockpaperscissors: "Rock Paper Scissors",
    dicegame: "Dice Game"
  };

  const isFinished = tournament.status === "finished";
  const isDraw = tournament.winner === "DRAW";
  const player1Wins = String(tournament.winner) === String(player1);
  const player2Wins = String(tournament.winner) === String(player2);

  return (
    <div className="tournament-scoreboard">
      {/* Header */}
      <div className="scoreboard-header">
        <h2 className="scoreboard-title">🏆 Tournament</h2>
        <div className="scoreboard-progress">
          Round {tournament.currentRound} of {tournament.totalRounds}
        </div>
      </div>

      {/* Current Scores */}
      <div className="scoreboard-scores">
        <div className={`score-card ${player1Wins ? "winner" : ""}`}>
          <div className="score-name">{player1Name}</div>
          <div className="score-points">{tournament.scores[player1]}</div>
          {player1Wins && <div className="score-badge">🏆 Winner</div>}
        </div>

        <div className="score-vs">VS</div>

        <div className={`score-card ${player2Wins ? "winner" : ""}`}>
          <div className="score-name">{player2Name}</div>
          <div className="score-points">{tournament.scores[player2]}</div>
          {player2Wins && <div className="score-badge">🏆 Winner</div>}
        </div>
      </div>

      {/* Round Results */}
      <div className="scoreboard-results">
        <h3>Round Results</h3>
        <div className="results-list">
          {tournament.roundResults.map((result, idx) => {
            const roundNum = idx + 1;
            const isCurrentRound = roundNum === tournament.currentRound;
            const p1Points = result.points[player1];
            const p2Points = result.points[player2];

            return (
              <div
                key={idx}
                className={`result-item ${isCurrentRound ? "current" : ""}`}
              >
                <div className="result-round">
                  <span className="result-label">Round {roundNum}</span>
                  <span className="result-icon">
                    {gameIcons[result.gameType]}
                  </span>
                  <span className="result-game">{gameNames[result.gameType]}</span>
                </div>

                <div className="result-outcome">
                  <div className="result-player">
                    <span className="result-name">{player1Name}</span>
                    <span className={`result-points ${p1Points > p2Points ? "win" : p1Points === p2Points ? "draw" : ""}`}>
                      {p1Points}
                    </span>
                  </div>
                  <span className="result-divider">
                    {result.winner === "DRAW" ? "=" : "-"}
                  </span>
                  <div className="result-player">
                    <span className={`result-points ${p2Points > p1Points ? "win" : p2Points === p1Points ? "draw" : ""}`}>
                      {p2Points}
                    </span>
                    <span className="result-name">{player2Name}</span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Upcoming rounds */}
          {tournament.currentRound < tournament.totalRounds && (
            <>
              {Array.from({ length: tournament.totalRounds - tournament.currentRound }).map(
                (_, idx) => {
                  const roundNum = tournament.currentRound + idx + 1;
                  const gameType = tournament.gameSequence[roundNum - 1];

                  return (
                    <div key={`upcoming-${idx}`} className="result-item upcoming">
                      <div className="result-round">
                        <span className="result-label">Round {roundNum}</span>
                        <span className="result-icon">
                          {gameIcons[gameType]}
                        </span>
                        <span className="result-game">{gameNames[gameType]}</span>
                      </div>
                      <div className="result-status">Coming up...</div>
                    </div>
                  );
                }
              )}
            </>
          )}
        </div>
      </div>

      {/* Status & Actions */}
      <div className="scoreboard-actions">
        {isFinished ? (
          <div className="scoreboard-finished">
            <div className="finished-message">
              {isDraw ? (
                <>
                  <div className="finished-emoji">🤝</div>
                  <div className="finished-text">It's a Tie!</div>
                </>
              ) : player1Wins ? (
                <>
                  <div className="finished-emoji">🏆</div>
                  <div className="finished-text">
                    {player1Name} Wins the Tournament!
                  </div>
                </>
              ) : (
                <>
                  <div className="finished-emoji">🏆</div>
                  <div className="finished-text">
                    {player2Name} Wins the Tournament!
                  </div>
                </>
              )}
            </div>
            <div className="final-summary">
              <div className="summary-item">
                <span className="summary-label">{player1Name}</span>
                <span className="summary-value">{tournament.scores[player1]} pts</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">{player2Name}</span>
                <span className="summary-value">{tournament.scores[player2]} pts</span>
              </div>
            </div>
            <button className="action-btn secondary" onClick={onExitTournament}>
              Exit Tournament
            </button>
          </div>
        ) : (
          <button className="action-btn primary" onClick={onNextRound}>
            Continue to Next Round
          </button>
        )}
      </div>
    </div>
  );
}
