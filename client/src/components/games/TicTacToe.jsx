import React from "react";
import "./styles/tictactoe.css";

export default function TicTacToe({
	game,
	myId,
	playerNames,
	onMove,
	onPlayAgain,
	onExitGame,
	onShareGame
}) {
	if (!game) {
		return <div className="ttt-container">Connecting to game…</div>;
	}

	const board = game.board || ["", "", "", "", "", "", "", "", ""];
	const status = game.status || "waiting";
	const turn = game.turn;
	const winner = game.winner;
	const gameId = game.gameId || game.roomId || game._id;

	const symbolFor = (playerId) => {
		if (!game.players || game.players.length < 2) return "";
		return String(game.players[0]) === String(playerId) ? "X" : "O";
	};

	const mySymbol = symbolFor(myId);
	const opponentId = game.players?.find((p) => String(p) !== String(myId));
	const opponentName = opponentId && playerNames ? (playerNames[opponentId] || "Opponent") : "Opponent";

	const getStatusText = () => {
		if (status === "finished") {
			if (winner === "DRAW") return "🤝 Draw";
			if (winner && String(winner) === String(myId)) return "🏆 You won";
			return "❌ You lost";
		}
		if (!turn) return "Waiting";
		return String(turn) === String(myId) ? "Your turn" : `${opponentName}'s turn`;
	};

	const canPlay = status === "playing" && String(turn) === String(myId);

	return (
		<div className="ttt-container" data-game-id={gameId}>
			<div className="ttt-header">
				<div className="ttt-title">🎮 Tic Tac Toe</div>
				<div className="ttt-sub">You: <strong>{mySymbol || "?"}</strong> · vs · {opponentName}</div>
				<div className="ttt-status">{getStatusText()}</div>
			</div>

			<div className="ttt-board">
				{board.map((cell, index) => (
					<button
						key={index}
						className={`ttt-cell ${cell || ""}`}
						disabled={!canPlay || !!cell}
						onClick={() => onMove && onMove(index)}
					>
						{cell}
					</button>
				))}
			</div>

			<div className="ttt-footer">
				{status === "finished" && (
					<button className="ttt-btn primary" onClick={onPlayAgain}>Play Again</button>
				)}
				<button className="ttt-btn" onClick={onShareGame}>Share Game</button>
				<button className="ttt-btn" onClick={onExitGame}>Exit Game</button>
			</div>
		</div>
	);
}
