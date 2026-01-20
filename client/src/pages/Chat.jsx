import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { API_BASE_URL } from "../config/api";
import ChatList from "../components/chat/ChatList";
import ChatWindow from "../components/chat/ChatWindow";
import CreateGroupModal from "./CreateGroupModal";
import GroupList from "../components/group/GroupList";
import GroupSettingsModal from "../components/group/GroupSettingsModal";
import CallModal from "../components/call/CallModal";
import { useNavigate } from "react-router-dom";
import GameRenderer from "../components/games/GameRenderer";
import GameSelector from "../components/GameSelector";
import GameRequestModalV2 from "../components/games/GameRequestModalV2";
import TournamentScoreboard from "../components/tournament/TournamentScoreboard";
import forwardStyles from "./forwardStyles";
import { useChatSocket } from "../hooks/useChatSocket";
import { useMessages } from "../hooks/useMessages";
import { useCalls } from "../hooks/useCalls";
import { useGames } from "../hooks/useGames";

export default function Chat() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [chats, setChats] = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState({});
  const [lastSeen, setLastSeen] = useState({});
  const [typingUser, setTypingUser] = useState(null);

  const [showUID, setShowUID] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showGroupList, setShowGroupList] = useState(false);
  const [showGroupSettings, setShowGroupSettings] = useState(false);
  const [showForwardModal, setShowForwardModal] = useState(false);
  const [forwardMessage, setForwardMessage] = useState(null);

  // Derived: active chat user
  const activeChatUser = chats.find((u) => u._id === activeUser);

  // Initialize custom hooks
  const socketRef = useChatSocket(
    user, 
    setChats, 
    setActiveUser, 
    setOnlineUsers, 
    setLastSeen, 
    setTypingUser,
    () => {} // fetchMessages - handled inside useMessages
  );

  const { messages, send, emitTyping, setMessages } = useMessages(
    user, 
    activeUser, 
    activeChatUser, 
    socketRef, 
    chats, 
    setChats
  );

  const { call, peerRef, localStreamRef, startCall, acceptCall, rejectCall, endCall } = useCalls(
    user, 
    socketRef
  );

  const {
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
  } = useGames(user, socketRef, activeUser, activeChatUser, chats);

  if (!user) {
    return <div style={{ padding: 40 }}>Loading...</div>;
  }

  function getStatusText() {
    if (!activeChatUser) return "";
    if (typingUser === activeUser) return "typing…";
    if (onlineUsers[activeUser]) return "Online";
    if (lastSeen[activeUser]) {
      const d = new Date(lastSeen[activeUser]);
      return `last seen ${d.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
      })}`;
    }
    return "Offline";
  }

  // Load chats and groups on mount
  useEffect(() => {
    async function load() {
      try {
        const usersRes = await fetch(`${API_BASE_URL}/users/${user.mongoId}`);
        const users = await usersRes.json();

        const groupsRes = await fetch(`${API_BASE_URL}/groups/my`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        const groups = groupsRes.ok ? await groupsRes.json() : [];

        const g = groups.map((grp) => ({ ...grp, isGroup: true }));
        const combined = [...g, ...users].map((c) => ({
          ...c,
          unreadCount: c.unreadCount || 0,
          lastMessage: c.lastMessage || "",
          lastMessageTime: c.lastMessageTime || null
        }));

        setChats(combined);
      } catch (err) {
        console.error('Failed to load chats/groups', err);
      }
    }

    load();
  }, [user.mongoId, user.token]);

  return (
    <div style={styles.app}>
      <div style={styles.left}>
        <div style={styles.leftHeader}>
          <div
            style={styles.avatar}
            onClick={() => navigate("/profile")}
          >
            {user.profilePic ? (
              <img
                src={`${API_BASE_URL}${user.profilePic}`}
                alt={user.fullName}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              user.fullName?.[0]
            )}
          </div>

          <div style={{ flex: 1 }}>
            <div style={styles.name}>
              {showUID ? user.userId : user.fullName}
            </div>
            <div style={styles.status}>
              {showUID ? "Your UID" : "Online"}
            </div>
          </div>

          <button
            style={styles.groupBtn}
            onClick={() => setShowCreateGroup(true)}
          >
            + Group
          </button>

          <button
            style={styles.groupListBtn}
            onClick={() => setShowGroupList(true)}
          >
            Groups
          </button>

          <button style={styles.logout} onClick={logout}>
            Logout
          </button>
        </div>

        <ChatList
          chats={chats}
          onlineUsers={onlineUsers}
          activeUser={activeUser}
          onSelect={setActiveUser}
          onCreateGroup={() => setShowCreateGroup(true)}
        />
      </div>

      <div style={styles.right}>
        <ChatWindow
          activeUser={activeUser}
          activeChatUser={activeChatUser}
          myId={user.mongoId}
          messages={messages}
          typingUser={typingUser}
          statusText={getStatusText()}
          onTyping={emitTyping}
          onSend={send}
          socket={socketRef}
          setCall={(type) => startCall(type, activeUser)}
          onOpenGroupSettings={() => setShowGroupSettings(true)}
          onDeleteMessage={async (messageId, forEveryone) => {
            try {
              const res = await fetch(`${API_BASE_URL}/messages/${messageId}/delete`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
                body: JSON.stringify({ forEveryone })
              });
              if (!res.ok) throw new Error('Delete failed');

              if (forEveryone) {
                setMessages((prev) =>
                  prev.map((m) =>
                    String(m._id) === String(messageId)
                      ? { ...m, deletedForEveryone: true }
                      : m
                  )
                );
              } else {
                setMessages((prev) => prev.filter((m) => String(m._id) !== String(messageId)));
              }
            } catch (err) {
              console.error('delete msg err', err);
            }
          }}
          onForwardMessage={async (message) => {
            setForwardMessage(message);
            setShowForwardModal(true);
          }}
          onRequestGame={() => sendGameRequest(activeUser, activeChatUser)}
          onShareGame={() => setShowShareGame(true)}
          gameActive={!!game}
          authToken={user.token}
          contacts={chats}
          onDeleteGroup={async (groupId) => {
            try {
              const res = await fetch(`${API_BASE_URL}/groups/delete`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
                body: JSON.stringify({ groupId })
              });
              if (!res.ok) throw new Error('Delete group failed');
              setChats((prev) => prev.filter((c) => String(c._id) !== String(groupId)));
              setActiveUser((prev) => (String(prev) === String(groupId) ? null : prev));
            } catch (err) {
              console.error('delete group err', err);
              alert('Failed to delete group');
            }
          }}
          onGroupUpdated={(updatedGroup) => {
            if (!updatedGroup || !updatedGroup._id) return;
            setChats((prev) => prev.map((c) => String(c._id) === String(updatedGroup._id) ? { ...updatedGroup, isGroup: true } : c));
          }}
        />

        {game && (
          <div style={styles.gameOverlay}>
            {tournament ? (
              tournament.status === "finished" || tournament.roundFinished ? (
                // Tournament finished OR round finished - show scoreboard
                <TournamentScoreboard
                  tournament={tournament}
                  playerNames={tournament.players ? tournament.players.reduce((acc, p) => ({ ...acc, [p]: lookupName(p) }), {}) : {}}
                  onNextRound={handleNextTournamentRound}
                  onExitTournament={handleExitGame}
                />
              ) : (
                // Tournament in progress - show game only
                <GameRenderer
                  game={game}
                  myId={user.mongoId}
                  playerNames={game.players ? game.players.reduce((acc, p) => ({ ...acc, [p]: lookupName(p) }), {}) : {}}
                  onMove={handleGameMove}
                  onPlayAgain={handlePlayAgain}
                  onExitGame={handleExitGame}
                  onShareGame={() => setShowShareGame(true)}
                  tournamentInfo={tournament ? {
                    currentRound: tournament.currentRound,
                    totalRounds: tournament.totalRounds,
                    scores: tournament.scores
                  } : null}
                />
              )
            ) : (
              <GameRenderer
                game={game}
                myId={user.mongoId}
                playerNames={game.players ? game.players.reduce((acc, p) => ({ ...acc, [p]: lookupName(p) }), {}) : {}}
                onMove={handleGameMove}
                onPlayAgain={handlePlayAgain}
                onExitGame={handleExitGame}
                onShareGame={() => setShowShareGame(true)}
              />
            )}

            {playAgainPending && (
              <div style={styles.gameHint}>Waiting for opponent to accept rematch…</div>
            )}
          </div>
        )}

        {showGameSelector && (
          <GameSelector
            availableGames={availableGames}
            onSelectGame={handleSelectGame}
            onSelectTournament={handleSelectTournament}
          />
        )}

        {incomingGameRequest && (
          <GameRequestModalV2
            fromUserName={lookupName(incomingGameRequest.from)}
            context={incomingGameRequest.context}
            availableGames={availableGames}
            requestData={incomingGameRequest}
            onAcceptGame={acceptGameRequest}
            onAcceptTournament={acceptTournamentRequest}
            onReject={rejectGameRequest}
          />
        )}

      {/* Forward modal */}
      {showForwardModal && (
        <div style={forwardStyles.backdrop} onClick={() => setShowForwardModal(false)}>
          <div style={forwardStyles.modal} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Forward message to</h3>
            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
              {chats.map((c) => (
                <div key={c._id} style={forwardStyles.row}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 18, background: '#ddd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{c.fullName?.[0]}</div>
                    <div>
                      <div style={{ fontWeight: 600 }}>{c.fullName}</div>
                      <div style={{ fontSize: 12, color: '#666' }}>{c.username}</div>
                    </div>
                  </div>
                  <div>
                    <button
                      onClick={() => {
                        const to = c._id;
                        const attach = forwardMessage.file ? { url: forwardMessage.file.url || `/uploads/${forwardMessage.file.name}`, type: forwardMessage.file.type, size: forwardMessage.file.size } : null;
                        if (c.isGroup) {
                          const cid = Date.now().toString() + '-' + Math.random().toString(36).slice(2,8);
                          socketRef.current && socketRef.current.emit('groupMsg', { groupId: to, text: forwardMessage.text || '', attachment: attach, cid });
                          setMessages((prev) => [
                            ...prev,
                            {
                              _id: Date.now().toString(),
                              cid,
                              from: user.mongoId,
                              to: to,
                              text: forwardMessage.text || '',
                              type: 'group',
                              file: forwardMessage.file ? { name: forwardMessage.file.name, type: forwardMessage.file.type, url: forwardMessage.file.url, size: forwardMessage.file.size } : null,
                              forwarded: true,
                              createdAt: new Date()
                            }
                          ]);
                        } else {
                          const payload = {
                            from: user.mongoId,
                            to,
                            text: forwardMessage.text || '',
                            attachment: attach,
                            forwarded: true
                          };
                          socketRef.current && socketRef.current.emit('msg', payload);
                          setMessages((prev) => [
                            ...prev,
                            {
                              _id: Date.now().toString(),
                              ...payload,
                              from: user.mongoId,
                              createdAt: new Date()
                            }
                          ]);
                        }
                        setShowForwardModal(false);
                        setForwardMessage(null);
                      }}
                    >Forward</button>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'right', marginTop: 12 }}>
              <button onClick={() => setShowForwardModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showShareGame && (
        <div style={forwardStyles.backdrop} onClick={() => setShowShareGame(false)}>
          <div style={forwardStyles.modal} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Share game invite</h3>
            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
              {chats.map((c) => (
                <div key={c._id} style={forwardStyles.row}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 18, background: '#ddd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{c.fullName?.[0] || c.name?.[0]}</div>
                    <div>
                      <div style={{ fontWeight: 600 }}>{c.fullName || c.name}</div>
                      <div style={{ fontSize: 12, color: '#666' }}>{c.username || c._id}</div>
                    </div>
                  </div>
                  <div>
                    <button
                      onClick={() => {
                        sendGameRequest(c._id, c);
                        setShowShareGame(false);
                      }}
                    >Invite</button>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'right', marginTop: 12 }}>
              <button onClick={() => setShowShareGame(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
        
      </div>

      {call && (
        <CallModal
          call={call}
          socket={socketRef}
          peerRef={peerRef}
          localStreamRef={localStreamRef}
          remoteStream={call.remoteStream}
          onAccept={acceptCall}
          onReject={rejectCall}
          onEnd={endCall}
        />
      )}

      {showCreateGroup && (
        <CreateGroupModal
          users={chats}
          myId={user.mongoId}
          onClose={() => setShowCreateGroup(false)}
          onCreated={(group) => {
            setChats((prev) => [group, ...prev]);
            setShowCreateGroup(false);
          }}
        />
      )}

      {showGroupList && (
        <div style={styles.groupListModal}>
          <div style={styles.groupListContainer}>
            <button
              style={styles.closeGroupList}
              onClick={() => setShowGroupList(false)}
            >
              ✕
            </button>
            <GroupList
              groups={chats.filter(c => c.isGroup)}
              onGroupClick={(group) => {
                setActiveUser(group._id);
                setShowGroupList(false);
              }}
              activeGroupId={activeUser}
              onlineUsers={onlineUsers}
            />
          </div>
        </div>
      )}

      {showGroupSettings && activeChatUser?.isGroup && (
        <GroupSettingsModal
          group={activeChatUser}
          onClose={() => setShowGroupSettings(false)}
          onUpdated={(updatedGroup) => {
            console.log("🔄 Group updated in Chat.jsx:", updatedGroup);
            setChats((prev) =>
              prev.map((c) => {
                if (String(c._id) === String(updatedGroup._id)) {
                  console.log("✅ Updating group in chats list:", updatedGroup.profilePic);
                  return { ...updatedGroup, isGroup: true };
                }
                return c;
              })
            );
          }}
          onLeave={() => {
            setChats((prev) =>
              prev.filter((c) => String(c._id) !== String(activeUser))
            );
            setActiveUser(null);
          }}
          onDelete={() => {
            setChats((prev) =>
              prev.filter((c) => String(c._id) !== String(activeUser))
            );
            setActiveUser(null);
          }}
        />
      )}
    </div>
  );
}

const styles = {
  app: { display: "flex", height: "100vh", background: "#f0f2f5" },
  left: { width: 420, background: "#fff", borderRight: "1px solid #d1d7db" },
  leftHeader: {
    height: 64,
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "0 16px",
    background: "#f0f2f5"
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: "50%",
    background: "#00a884",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    overflow: "hidden"
  },
  name: { fontWeight: 600, fontSize: 14 },
  status: { fontSize: 11, color: "#667781" },
  logout: {
    background: "none",
    border: "none",
    color: "#00a884",
    fontWeight: 600,
    cursor: "pointer"
  },
  groupBtn: {
    background: "none",
    border: "1px solid #00a884",
    color: "#00a884",
    fontWeight: 600,
    padding: "4px 8px",
    borderRadius: 4,
    cursor: "pointer"
  },
  groupListBtn: {
    background: "#00a884",
    border: "none",
    color: "#fff",
    fontWeight: 600,
    padding: "4px 12px",
    borderRadius: 4,
    cursor: "pointer"
  },
  groupListModal: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000
  },
  groupListContainer: {
    width: 480,
    maxWidth: "90%",
    height: "80vh",
    background: "#fff",
    borderRadius: 12,
    overflow: "hidden",
    position: "relative"
  },
  closeGroupList: {
    position: "absolute",
    top: 16,
    right: 16,
    background: "none",
    border: "none",
    fontSize: 24,
    cursor: "pointer",
    color: "#666",
    zIndex: 10,
    width: 32,
    height: 32,
    display: "flex",
    alignItems: "center",
    justifyContent: "center"
  },
  right: { flex: 1, background: "#efeae2", position: "relative" },
  gameOverlay: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "rgba(0,0,0,0.45)",
    zIndex: 30,
    padding: "16px"
  },
  gameHint: {
    position: "absolute",
    bottom: 28,
    background: "#0f172a",
    color: "#e5e7eb",
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid #1f2937",
    boxShadow: "0 8px 18px rgba(0,0,0,0.45)"
  }
};
