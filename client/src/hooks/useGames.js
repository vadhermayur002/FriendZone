import { useEffect, useState } from 'react';
import { connectSocket } from '../socket/socket';
import { API_BASE_URL } from '../config/api';

const getGameId = (g) => (g ? g.gameId || g.roomId || g._id : null);

/**
 * Custom hook for managing game and tournament logic
 * Handles game requests, moves, and tournament state
 */
export function useGames(user, socketRef, activeUser, activeChatUser, chats) {
  const [game, setGame] = useState(null);
  const [incomingGameRequest, setIncomingGameRequest] = useState(null);
  const [showShareGame, setShowShareGame] = useState(false);
  const [playAgainPending, setPlayAgainPending] = useState(false);
  const [showGameSelector, setShowGameSelector] = useState(false);
  const [tournament, setTournament] = useState(null);
  const [availableGames, setAvailableGames] = useState([]);

  const lookupName = (id) => {
    const match = chats.find((c) => String(c._id) === String(id));
    if (!match) return "";
    return match.fullName || match.name || match.username || "Player";
  };

  // Game socket listeners
  useEffect(() => {
    const socket = connectSocket(user.token);
    if (!socket) return;

    const handleIncoming = (payload) => {
      if (String(payload.from) === String(user.mongoId)) return;
      setIncomingGameRequest(payload);
    };

    const handleStart = (payload) => {
      setGame({
        ...payload,
        board: payload.board && payload.board.length ? payload.board : ["", "", "", "", "", "", "", "", ""]
      });
      setPlayAgainPending(false);
    };

    const handleUpdate = (payload) => {
      setGame({
        ...payload,
        board: payload.board && payload.board.length ? payload.board : ["", "", "", "", "", "", "", "", ""]
      });
      if (payload.status === "finished") {
        setPlayAgainPending(false);
      }
    };

    const handleEnd = () => {
      setGame(null);
      setPlayAgainPending(false);
    };

    // Tournament handlers
    const handleTournamentStarted = (payload) => {
      setTournament(payload);
      setGame(payload.currentGame);
    };

    const handleTournamentGameUpdate = (payload) => {
      setTournament(payload.tournament);
      setGame(payload.game);
    };

    const handleTournamentRoundStarted = (payload) => {
      setTournament(payload);
      setGame(payload.currentGame);
    };

    const handleTournamentFinished = (payload) => {
      setTournament(payload);
      setGame(null);
    };

    const handleTournamentEnd = () => {
      setTournament(null);
      setGame(null);
    };

    socket.on("game:incoming", handleIncoming);
    socket.on("game:start", handleStart);
    socket.on("game:update", handleUpdate);
    socket.on("game:end", handleEnd);
    socket.on("game:reject", () => setIncomingGameRequest(null));
    socket.on("game:playAgainPending", () => setPlayAgainPending(true));
    
    socket.on("tournament:started", handleTournamentStarted);
    socket.on("tournament:gameUpdate", handleTournamentGameUpdate);
    socket.on("tournament:roundStarted", handleTournamentRoundStarted);
    socket.on("tournament:finished", handleTournamentFinished);
    socket.on("tournament:ended", handleTournamentEnd);

    return () => {
      socket.off("game:incoming", handleIncoming);
      socket.off("game:start", handleStart);
      socket.off("game:update", handleUpdate);
      socket.off("game:end", handleEnd);
      socket.off("game:reject");
      socket.off("game:playAgainPending");
      socket.off("tournament:started", handleTournamentStarted);
      socket.off("tournament:gameUpdate", handleTournamentGameUpdate);
      socket.off("tournament:roundStarted", handleTournamentRoundStarted);
      socket.off("tournament:finished", handleTournamentFinished);
      socket.off("tournament:ended", handleTournamentEnd);
    };
  }, [user.token, user.mongoId]);

  // Fetch available games
  useEffect(() => {
    async function loadGames() {
      try {
        const res = await fetch(`${API_BASE_URL}/games/available`);
        const games = res.ok ? await res.json() : [];
        setAvailableGames(games);
      } catch (err) {
        console.error('Failed to load available games', err);
      }
    }
    loadGames();
  }, []);

  function sendGameRequest(targetId = activeUser, targetChat = activeChatUser) {
    if (!socketRef.current || !targetId) return;
    setShowGameSelector(true);
  }

  function acceptGameRequest(gameType) {
    if (!socketRef.current || !incomingGameRequest) return;
    socketRef.current.emit("game:accept", {
      from: incomingGameRequest.from,
      context: incomingGameRequest.context || "direct",
      gameType: gameType || "tictactoe"
    });
    setIncomingGameRequest(null);
  }

  function acceptTournamentRequest() {
    if (!socketRef.current || !incomingGameRequest) return;
    socketRef.current.emit("tournament:accept", {
      from: incomingGameRequest.from,
      context: incomingGameRequest.context || "direct"
    });
    setIncomingGameRequest(null);
  }

  function rejectGameRequest() {
    if (!socketRef.current || !incomingGameRequest) return;
    socketRef.current.emit("game:reject", { from: incomingGameRequest.from });
    setIncomingGameRequest(null);
  }

  function handleSelectGame(gameType) {
    if (!socketRef.current || !activeUser) return;
    const context = activeChatUser && activeChatUser.isGroup ? "group" : "direct";
    socketRef.current.emit("game:request", { 
      to: activeUser, 
      context,
      gameType 
    });
    setShowGameSelector(false);
  }

  function handleSelectTournament() {
    if (!socketRef.current || !activeUser) return;
    const context = activeChatUser && activeChatUser.isGroup ? "group" : "direct";
    socketRef.current.emit("tournament:request", { 
      to: activeUser, 
      context
    });
    setShowGameSelector(false);
  }

  function handleGameMove(moveData) {
    if (!socketRef.current || !game) return;
    const gameId = getGameId(game);
    if (!gameId) return;
    
    const payload = { gameId };
    
    if (game.gameType === "tictactoe") {
      payload.index = moveData;
    } else if (game.gameType === "rockpaperscissors") {
      payload.move = moveData;
    } else if (game.gameType === "dicegame") {
      payload.action = moveData;
    }
    
    if (tournament) {
      payload.tournamentId = tournament.tournamentId;
      socketRef.current.emit("tournament:gameMove", payload);
    } else {
      socketRef.current.emit("game:move", payload);
    }
  }

  function handlePlayAgain() {
    if (!socketRef.current || !game) return;
    const gameId = getGameId(game);
    if (!gameId) return;
    socketRef.current.emit("game:playAgain", { gameId });
  }

  function handleNextTournamentRound() {
    if (!socketRef.current || !tournament) return;
    socketRef.current.emit("tournament:nextRound", { tournamentId: tournament.tournamentId });
  }

  function handleExitGame() {
    if (socketRef.current && game) {
      const gameId = getGameId(game);
      if (gameId) {
        if (tournament) {
          socketRef.current.emit("tournament:exit", { tournamentId: tournament.tournamentId });
        } else {
          socketRef.current.emit("game:exit", { gameId });
        }
      }
    }
    setGame(null);
    setTournament(null);
    setPlayAgainPending(false);
  }

  return {
    game,
    incomingGameRequest,
    showShareGame,
    setShowShareGame,
    playAgainPending,
    showGameSelector,
    setShowGameSelector,
    tournament,
    availableGames,
    lookupName,
    sendGameRequest,
    acceptGameRequest,
    acceptTournamentRequest,
    rejectGameRequest,
    handleSelectGame,
    handleSelectTournament,
    handleGameMove,
    handlePlayAgain,
    handleNextTournamentRound,
    handleExitGame
  };
}
