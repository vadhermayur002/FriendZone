import React, { useState } from "react";
import "./styles/gameRequestModalV2.css";

/**
 * GAME REQUEST MODAL V2
 * Enhanced version supporting both single games and tournaments
 */
export default function GameRequestModalV2({
  fromUserName,
  context,
  availableGames = [],
  onAcceptGame,
  onAcceptTournament,
  onReject,
  requestData
}) {
  // Check if this is a tournament request or game request
  const isTournamentRequest = requestData?.mode === "tournament" || requestData?.isTournament;
  const initialMode = isTournamentRequest ? "tournament" : "game";
  const initialGame = requestData?.gameType || availableGames[0]?.name || "tictactoe";
  
  const [selectedMode, setSelectedMode] = useState(initialMode);
  const [selectedGame, setSelectedGame] = useState(initialGame);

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

  const handleAccept = () => {
    if (selectedMode === "game") {
      onAcceptGame && onAcceptGame(selectedGame);
    } else {
      onAcceptTournament && onAcceptTournament();
    }
  };

  return (
    <div className="game-request-modal-v2">
      <div className="game-request-overlay" onClick={onReject} />
      <div className="game-request-container">
        <div className="game-request-header">
          <h3>🎮 Game Invitation</h3>
          <button className="close-btn" onClick={onReject}>✕</button>
        </div>

        <div className="game-request-body">
          <p className="game-request-text">
            <strong>{fromUserName || "Someone"}</strong> wants to play with you
            {context === "group" ? <span> in this group</span> : null}
          </p>

          {/* Mode Selection */}
          <div className="request-mode-tabs">
            <button
              className={`mode-btn ${selectedMode === "game" ? "active" : ""}`}
              onClick={() => setSelectedMode("game")}
            >
              🎮 Single Game
            </button>
            <button
              className={`mode-btn ${selectedMode === "tournament" ? "active" : ""}`}
              onClick={() => setSelectedMode("tournament")}
            >
              🏆 Tournament
            </button>
          </div>

          {/* Single Game Mode */}
          {selectedMode === "game" && (
            <div className="mode-section">
              <div className="game-options">
                {availableGames.map((game) => (
                  <label key={game.name} className="game-option">
                    <input
                      type="radio"
                      name="game"
                      value={game.name}
                      checked={selectedGame === game.name}
                      onChange={(e) => setSelectedGame(e.target.value)}
                    />
                    <span className="game-option-content">
                      <span className="game-option-icon">
                        {gameIcons[game.name] || game.icon}
                      </span>
                      <span className="game-option-name">
                        {gameNames[game.name] || game.displayName}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Tournament Mode */}
          {selectedMode === "tournament" && (
            <div className="mode-section tournament-section">
              <h4>🏆 Best of 3 Tournament</h4>
              <p className="tournament-desc">
                Play all 3 games and compete for the championship!
              </p>
              <div className="tournament-preview">
                <div className="tournament-game">
                  <span className="game-preview-icon">🎮</span>
                  <span className="game-preview-name">Tic Tac Toe</span>
                </div>
                <div className="tournament-game">
                  <span className="game-preview-icon">✋</span>
                  <span className="game-preview-name">Rock Paper Scissors</span>
                </div>
                <div className="tournament-game">
                  <span className="game-preview-icon">🎲</span>
                  <span className="game-preview-name">Dice Game</span>
                </div>
              </div>
              <div className="scoring-badge">
                <span className="badge-label">Scoring:</span>
                <span className="badge-value">Win = 1pt | Draw = 0.5pt | Loss = 0pt</span>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="game-request-footer">
          <button className="btn-reject" onClick={onReject}>Decline</button>
          <button className="btn-accept" onClick={handleAccept}>
            {selectedMode === "game" ? "Play" : "Start Tournament"}
          </button>
        </div>
      </div>
    </div>
  );
}
