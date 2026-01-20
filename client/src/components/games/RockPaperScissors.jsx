import React from "react";

/**
 * ROCK PAPER SCISSORS GAME COMPONENT
 */
export default function RockPaperScissors({
  game,
  myId,
  playerNames,
  onMove,
  onPlayAgain,
  onExitGame,
  onShareGame
}) {
  if (!game) {
    return <div className="rps-container">Connecting to game…</div>;
  }

  const moves = ["rock", "paper", "scissors"];
  const icons = { rock: "🪨", paper: "📄", scissors: "✂️" };
  const status = game.status || "waiting";
  const opponentId = game.players?.find((p) => String(p) !== String(myId));
  const opponentName = opponentId && playerNames ? (playerNames[opponentId] || "Opponent") : "Opponent";
  const myIndex = String(game.players[0]) === String(myId) ? 0 : 1;
  const round = game.round || 1;
  const maxRounds = game.maxRounds || 3;
  const scores = game.scores || [0, 0];

  const getStatusText = () => {
    if (status === "finished") {
      if (String(game.winner) === String(myId)) return "🏆 You won the match!";
      return "❌ You lost the match";
    }
    if (status === "playing") {
      if (game.moves[myIndex] === null) return "Your turn - choose a move";
      if (game.moves[1 - myIndex] === null) return `Waiting for ${opponentName}...`;
      return "Round result";
    }
    return "Loading...";
  };

  const myMove = game.moves ? game.moves[myIndex] : null;
  const opponentMove = game.moves ? game.moves[1 - myIndex] : null;
  const canPlay = status === "playing" && myMove === null;

  return (
    <div className="rps-container">
      <div className="rps-header">
        <div className="rps-title">✋ Rock Paper Scissors</div>
        <div className="rps-round">Round {round}/{maxRounds}</div>
        <div className="rps-status">{getStatusText()}</div>
      </div>

      <div className="rps-scores">
        <div className="rps-score-card">
          <div className="rps-player-name">You</div>
          <div className="rps-score-value">{scores[myIndex]}</div>
        </div>
        <div className="rps-vs">vs</div>
        <div className="rps-score-card">
          <div className="rps-player-name">{opponentName}</div>
          <div className="rps-score-value">{scores[1 - myIndex]}</div>
        </div>
      </div>

      <div className="rps-game-area">
        <div className="rps-player-area">
          <div className="rps-player-label">Your Move</div>
          <div className="rps-move-display">
            {myMove ? icons[myMove] : "❓"}
          </div>
          {myMove && <div className="rps-move-text">{myMove}</div>}
        </div>

        <div className="rps-vs-text">vs</div>

        <div className="rps-player-area">
          <div className="rps-player-label">Opponent</div>
          <div className="rps-move-display">
            {opponentMove && status === "finished" ? icons[opponentMove] : "❓"}
          </div>
          {opponentMove && status === "finished" && <div className="rps-move-text">{opponentMove}</div>}
        </div>
      </div>

      {canPlay && (
        <div className="rps-buttons">
          {moves.map((move) => (
            <button
              key={move}
              className="rps-btn"
              onClick={() => onMove && onMove(move)}
            >
              <span className="rps-btn-icon">{icons[move]}</span>
              <span className="rps-btn-text">{move}</span>
            </button>
          ))}
        </div>
      )}

      <div className="rps-footer">
        {status === "finished" && (
          <button className="rps-btn-action primary" onClick={onPlayAgain}>Play Again</button>
        )}
        <button className="rps-btn-action" onClick={onShareGame}>Share Game</button>
        <button className="rps-btn-action" onClick={onExitGame}>Exit Game</button>
      </div>
    </div>
  );
}

const styles = `
.rps-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  background: white;
  border-radius: 12px;
  max-width: 500px;
  width: 100%;
}

.rps-header {
  text-align: center;
}

.rps-title {
  font-size: 24px;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 8px;
}

.rps-round {
  font-size: 12px;
  color: #999;
  margin-bottom: 4px;
}

.rps-status {
  font-size: 14px;
  color: #666;
  font-weight: 500;
}

.rps-scores {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: #f5f5f5;
  padding: 12px;
  border-radius: 8px;
}

.rps-score-card {
  flex: 1;
  text-align: center;
}

.rps-player-name {
  font-size: 12px;
  color: #999;
  margin-bottom: 4px;
}

.rps-score-value {
  font-size: 24px;
  font-weight: 700;
  color: #007AFF;
}

.rps-vs {
  color: #ccc;
  font-weight: 700;
}

.rps-game-area {
  display: flex;
  align-items: center;
  justify-content: space-around;
  gap: 16px;
  padding: 24px 12px;
  background: linear-gradient(135deg, #f0f8ff 0%, #f0fff0 100%);
  border-radius: 8px;
}

.rps-player-area {
  text-align: center;
  flex: 1;
}

.rps-player-label {
  font-size: 12px;
  color: #999;
  margin-bottom: 8px;
  font-weight: 500;
}

.rps-move-display {
  font-size: 64px;
  margin-bottom: 8px;
  min-height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.rps-move-text {
  font-size: 13px;
  color: #666;
  font-weight: 500;
  text-transform: capitalize;
}

.rps-vs-text {
  font-size: 18px;
  color: #ccc;
  font-weight: 700;
}

.rps-buttons {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
}

.rps-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  background: white;
  cursor: pointer;
  transition: all 0.3s ease;
  flex: 1;
  min-width: 100px;
}

.rps-btn:hover {
  border-color: #007AFF;
  background: #f0f8ff;
}

.rps-btn-icon {
  font-size: 28px;
}

.rps-btn-text {
  font-size: 12px;
  font-weight: 600;
  color: #1a1a1a;
  text-transform: capitalize;
}

.rps-footer {
  display: flex;
  gap: 8px;
}

.rps-btn-action {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 6px;
  background: #e0e0e0;
  color: #666;
  font-weight: 600;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.rps-btn-action:hover {
  background: #d0d0d0;
}

.rps-btn-action.primary {
  background: linear-gradient(135deg, #007AFF 0%, #0051d5 100%);
  color: white;
}

.rps-btn-action.primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 122, 255, 0.3);
}
`;

if (typeof document !== 'undefined' && !document.getElementById('rps-styles')) {
  const styleEl = document.createElement('style');
  styleEl.id = 'rps-styles';
  styleEl.textContent = styles;
  document.head.appendChild(styleEl);
}
