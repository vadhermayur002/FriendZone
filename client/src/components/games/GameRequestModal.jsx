import React from "react";
import "./styles/gameModal.css";

export default function GameRequestModal({
	fromUserName,
	context,
	onAccept,
	onReject
}) {
	return (
		<div className="game-modal-overlay">
			<div className="game-modal">
				<h3>🎮 Game Invitation</h3>
				<p>
					<strong>{fromUserName || "Someone"}</strong> wants to play<br />
					<b>Tic Tac Toe</b>
					{context === "group" ? <span> in this group</span> : null}
				</p>

				<div className="game-modal-actions">
					<button className="accept" onClick={onAccept}>Accept</button>
					<button className="reject" onClick={onReject}>Reject</button>
				</div>
			</div>
		</div>
	);
}
