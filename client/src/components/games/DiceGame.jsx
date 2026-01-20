import React from "react";

/**
 * DICE GAME COMPONENT
 * Players take turns rolling dice, first to 20 wins
 */
export default function DiceGame({
  game,
  myId,
  playerNames,
  onMove,
  onPlayAgain,
  onExitGame,
  onShareGame
}) {
  if (!game) {
    return <div className="dice-container">Connecting to game…</div>;
  }

  const status = game.status || "waiting";
  const opponentId = game.players?.find((p) => String(p) !== String(myId));
  const opponentName = opponentId && playerNames ? (playerNames[opponentId] || "Opponent") : "Opponent";
  const myIndex = String(game.players[0]) === String(myId) ? 0 : 1;
  const scores = game.scores || [0, 0];
  const isMyTurn = String(game.currentPlayer) === String(myId);
  const lastRoll = game.lastRoll;

  const getStatusText = () => {
    if (status === "finished") {
      if (String(game.winner) === String(myId)) return "🏆 You won!";
      return `❌ ${opponentName} won`;
    }
    if (status === "playing") {
      return isMyTurn ? "Your turn - Roll the dice!" : `${opponentName}'s turn...`;
    }
    return "Loading...";
  };

  const canRoll = status === "playing" && isMyTurn;

  return (
    <div className="dice-container">
      <div className="dice-header">
        <div className="dice-title">🎲 Dice Game</div>
        <div className="dice-subtitle">First to 20 points wins!</div>
        <div className="dice-status">{getStatusText()}</div>
      </div>

      <div className="dice-scores">
        <div className="dice-score-card">
          <div className="dice-player-name">You</div>
          <div className="dice-score-value">{scores[myIndex]}</div>
          <div className="dice-target">/20</div>
        </div>
        <div className="dice-vs">vs</div>
        <div className="dice-score-card">
          <div className="dice-player-name">{opponentName}</div>
          <div className="dice-score-value">{scores[1 - myIndex]}</div>
          <div className="dice-target">/20</div>
        </div>
      </div>

      <div className="dice-game-area">
        {lastRoll && (
          <div className="dice-roll-display">
            <div className="dice-roll-label">Last roll</div>
            <div className="dice-roll-value">
              <span className="dice-icon">🎲</span>
              <span className="dice-number">{lastRoll}</span>
            </div>
          </div>
        )}
      </div>

      {canRoll && (
        <button className="dice-roll-btn" onClick={() => onMove && onMove("roll")}>
          <span className="dice-btn-icon">🎲</span>
          <span className="dice-btn-text">Roll Dice</span>
        </button>
      )}

      {!canRoll && status === "playing" && (
        <div className="dice-waiting">
          {isMyTurn ? "Waiting..." : `Waiting for ${opponentName} to roll...`}
        </div>
      )}

      <div className="dice-footer">
        {status === "finished" && (
          <button className="dice-btn-action primary" onClick={onPlayAgain}>Play Again</button>
        )}
        <button className="dice-btn-action" onClick={onShareGame}>Share Game</button>
        <button className="dice-btn-action" onClick={onExitGame}>Exit Game</button>
      </div>
    </div>
  );
}

const styles = `
.dice-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px;
  background: white;
  border-radius: 12px;
  max-width: 500px;
  width: 100%;
}

.dice-header {
  text-align: center;
}

.dice-title {
  font-size: 28px;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 4px;
}

.dice-subtitle {
  font-size: 13px;
  color: #999;
  margin-bottom: 12px;
}

.dice-status {
  font-size: 16px;
  color: #666;
  font-weight: 600;
}

.dice-scores {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: linear-gradient(135deg, #fff9e6 0%, #fff0f0 100%);
  padding: 16px;
  border-radius: 10px;
}

.dice-score-card {
  flex: 1;
  text-align: center;
}

.dice-player-name {
  font-size: 12px;
  color: #999;
  margin-bottom: 4px;
  font-weight: 500;
}

.dice-score-value {
  font-size: 32px;
  font-weight: 700;
  color: #d4a517;
  line-height: 1;
}

.dice-target {
  font-size: 12px;
  color: #999;
  margin-top: 2px;
}

.dice-vs {
  color: #ccc;
  font-weight: 700;
}

.dice-game-area {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  background: linear-gradient(135deg, #f0f8ff 0%, #fff9e6 100%);
  border-radius: 10px;
  min-height: 140px;
}

.dice-roll-display {
  text-align: center;
}

.dice-roll-label {
  font-size: 12px;
  color: #999;
  margin-bottom: 12px;
  font-weight: 500;
}

.dice-roll-value {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.dice-icon {
  font-size: 48px;
  animation: roll 0.6s ease-in-out;
}

@keyframes roll {
  0% { transform: rotateX(0deg) rotateY(0deg); }
  50% { transform: rotateX(180deg) rotateY(180deg); }
  100% { transform: rotateX(0deg) rotateY(0deg); }
}

.dice-number {
  font-size: 48px;
  font-weight: 700;
  color: #d4a517;
}

.dice-roll-btn {
  padding: 18px 32px;
  border: 2px solid #d4a517;
  border-radius: 10px;
  background: linear-gradient(135deg, #ffd700 0%, #ffed4e 100%);
  color: #1a1a1a;
  font-weight: 700;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
}

.dice-roll-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(212, 165, 23, 0.3);
}

.dice-btn-icon {
  font-size: 24px;
}

.dice-btn-text {
  font-size: 16px;
}

.dice-waiting {
  text-align: center;
  padding: 20px;
  background: #f5f5f5;
  border-radius: 8px;
  color: #999;
  font-size: 14px;
  font-weight: 500;
}

.dice-footer {
  display: flex;
  gap: 8px;
}

.dice-btn-action {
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

.dice-btn-action:hover {
  background: #d0d0d0;
}

.dice-btn-action.primary {
  background: linear-gradient(135deg, #d4a517 0%, #f4d76e 100%);
  color: #1a1a1a;
}

.dice-btn-action.primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(212, 165, 23, 0.3);
}
`;

if (typeof document !== 'undefined' && !document.getElementById('dice-styles')) {
  const styleEl = document.createElement('style');
  styleEl.id = 'dice-styles';
  styleEl.textContent = styles;
  document.head.appendChild(styleEl);
}
