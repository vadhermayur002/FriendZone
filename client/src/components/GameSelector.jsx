import React, { useState, useEffect } from "react";
import "./games/styles/gameSelector.css";

/**
 * GAME SELECTOR COMPONENT
 * Allows user to choose between different games or start a tournament
 */
export default function GameSelector({
  onSelectGame,
  onSelectTournament,
  availableGames = []
}) {
  const [selectedMode, setSelectedMode] = useState("single"); // "single" or "tournament"
  const [selectedGame, setSelectedGame] = useState(null);

  useEffect(() => {
    if (availableGames.length > 0 && !selectedGame) {
      setSelectedGame(availableGames[0].name);
    }
  }, [availableGames]);

  const handlePlayGame = () => {
    if (!selectedGame) {
      alert("Please select a game");
      return;
    }
    onSelectGame(selectedGame);
  };

  const handlePlayTournament = () => {
    onSelectTournament();
  };

  const gameIcons = {
    tictactoe: "🎮",
    rockpaperscissors: "✋",
    dicegame: "🎲"
  };

  return (
    <div className="game-selector-modal">
      <div className="game-selector-overlay" />
      <div className="game-selector-container">
        <h2 className="game-selector-title">🎯 Choose Game Mode</h2>

        {/* Mode Tabs */}
        <div className="mode-tabs">
          <button
            className={`mode-tab ${selectedMode === "single" ? "active" : ""}`}
            onClick={() => setSelectedMode("single")}
          >
            🎮 Single Game
          </button>
          <button
            className={`mode-tab ${selectedMode === "tournament" ? "active" : ""}`}
            onClick={() => setSelectedMode("tournament")}
          >
            🏆 Tournament
          </button>
        </div>

        {/* Single Game Mode */}
        {selectedMode === "single" && (
          <div className="mode-content">
            <h3>Select a Game</h3>
            <div className="games-grid">
              {availableGames.map((game) => (
                <div
                  key={game.name}
                  className={`game-card ${selectedGame === game.name ? "selected" : ""}`}
                  onClick={() => setSelectedGame(game.name)}
                >
                  <div className="game-icon">
                    {gameIcons[game.name] || game.icon}
                  </div>
                  <div className="game-name">{game.displayName}</div>
                  <div className="game-desc">
                    {game.name === "tictactoe" && "3x3 grid strategy"}
                    {game.name === "rockpaperscissors" && "Best of 3"}
                    {game.name === "dicegame" && "Race to 20"}
                  </div>
                </div>
              ))}
            </div>
            <button
              className="game-selector-btn primary"
              onClick={handlePlayGame}
              disabled={!selectedGame}
            >
              Play {selectedGame ? availableGames.find(g => g.name === selectedGame)?.displayName : "Game"}
            </button>
          </div>
        )}

        {/* Tournament Mode */}
        {selectedMode === "tournament" && (
          <div className="mode-content">
            <div className="tournament-info">
              <h3>🏆 Best of 3 Tournament</h3>
              <p>Play all 3 games and earn points!</p>
              <div className="tournament-rules">
                <div className="rule">
                  <span className="rule-icon">🎮</span>
                  <span className="rule-text">
                    <strong>Round 1:</strong> Tic Tac Toe
                  </span>
                </div>
                <div className="rule">
                  <span className="rule-icon">✋</span>
                  <span className="rule-text">
                    <strong>Round 2:</strong> Rock Paper Scissors
                  </span>
                </div>
                <div className="rule">
                  <span className="rule-icon">🎲</span>
                  <span className="rule-text">
                    <strong>Round 3:</strong> Dice Game
                  </span>
                </div>
              </div>
              <div className="scoring-info">
                <h4>Scoring:</h4>
                <ul>
                  <li>Win = 1 point</li>
                  <li>Draw = 0.5 points</li>
                  <li>Loss = 0 points</li>
                </ul>
                <p className="winner-text">
                  🏆 Player with highest total wins!
                </p>
              </div>
            </div>
            <button
              className="game-selector-btn primary"
              onClick={handlePlayTournament}
            >
              Start Tournament
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
