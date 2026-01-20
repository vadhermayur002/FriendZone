import React, { useEffect, useRef, useState } from "react";
import MessageBubble from "./MessageBubble";
import { formatDateLabel } from "../../utils/date";
import { API_BASE_URL } from "../../config/api";
import EmojiPicker from "emoji-picker-react";
import UserProfileModal from "../profile/UserProfileModal";

export default function ChatWindow({
  activeUser,
  activeChatUser,
  myId,
  messages,
  onSend,
  onTyping,
  typingUser,
  statusText,
  socket,
  setCall,
  onDeleteMessage,
  onForwardMessage,
  onDeleteGroup,
  onRequestGame,
  onShareGame,
  gameActive,
  authToken,
  contacts,
  onGroupUpdated,
  onOpenGroupSettings
}) {
  const inputRef = useRef(null);
  const messagesRef = useRef(null);
  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const [showEmoji, setShowEmoji] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [recording, setRecording] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const groupDpInputRef = useRef(null);
  const [managingMembers, setManagingMembers] = useState(false);
  const [showUserProfile, setShowUserProfile] = useState(false);

  // track previous messages count to detect appends vs initial load
  const prevCountRef = useRef(0);

  // Auto-scroll to bottom when new messages arrive or chat changes
  useEffect(() => {
    const el = messagesRef.current;
    if (!el) return;

    console.log("🎨 [CHATWINDOW RENDER] Messages count:", messages.length);

    // If new messages arrived, always scroll to bottom
    if (messages.length > prevCountRef.current) {
      setTimeout(() => {
        if (bottomRef.current) {
          bottomRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 50);
    }

    prevCountRef.current = messages.length;
  }, [messages]);

  // Scroll to bottom on chat switch
  useEffect(() => {
    prevCountRef.current = 0;
    setTimeout(() => {
      if (bottomRef.current) {
        bottomRef.current.scrollIntoView({ behavior: 'auto' });
      }
    }, 100);
  }, [activeUser]);

  function handleSend(e) {
    e.preventDefault();

    const text = inputRef.current.value.trim();

    if (!text && !selectedFile) return;

    onSend(text, selectedFile);

    inputRef.current.value = "";
    setSelectedFile(null);
    setShowEmoji(false);
  }

  async function toggleRecord() {
    if (recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    mediaRecorderRef.current = recorder;
    chunksRef.current = [];

    recorder.ondataavailable = (e) => chunksRef.current.push(e.data);

    recorder.onstop = async () => {
      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      const file = new File([blob], "voice-note.webm", { type: "audio/webm" });
      onSend("", file);
      stream.getTracks().forEach((t) => t.stop());
    };

    recorder.start();
    setRecording(true);
  }

  if (!activeUser || !activeChatUser) {
    return (
      <div style={styles.empty}>
        <h2>WhatsApp Web</h2>
        <p>Select a chat to start messaging</p>
      </div>
    );
  }

  let lastDate = null;

  return (
    <div style={styles.wrapper}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div 
            style={{ 
              ...styles.avatar, 
              overflow: "hidden",
              cursor: 'pointer',
              position: 'relative'
            }}
            onClick={() => {
              if (activeChatUser?.isGroup && onOpenGroupSettings) {
                onOpenGroupSettings();
              } else if (!activeChatUser?.isGroup) {
                setShowUserProfile(true);
              }
            }}
            title={activeChatUser?.isGroup ? "Click to view group info" : "Click to view profile"}
          >
            {activeChatUser.profilePic ? (
              <img
                src={`${API_BASE_URL}${activeChatUser.profilePic}`}
                alt={activeChatUser.fullName}
                style={styles.avatarImg}
              />
            ) : (
              activeChatUser.fullName?.[0]
            )}
            {activeChatUser.isGroup && String(activeChatUser.admin) === String(myId) && (
              <button
                title="Change group photo"
                onClick={(e) => {
                  e.stopPropagation();
                  groupDpInputRef.current && groupDpInputRef.current.click();
                }}
                style={{ position: 'absolute', bottom: -6, right: -6, background: '#fff', border: '1px solid #ddd', borderRadius: 12, width: 24, height: 24, cursor: 'pointer' }}
              >📷</button>
            )}
            <input
              ref={groupDpInputRef}
              type="file"
              hidden
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file || !authToken || !activeUser) return;
                try {
                  const fd = new FormData();
                  fd.append('file', file);
                  const up = await fetch(`${API_BASE_URL}/upload/file`, { method: 'POST', body: fd });
                  if (!up.ok) throw new Error('Upload failed');
                  const fileData = await up.json();
                  const res = await fetch(`${API_BASE_URL}/groups/update`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
                    body: JSON.stringify({ groupId: activeUser, profilePic: fileData.url })
                  });
                  if (!res.ok) throw new Error('Update group DP failed');
                  const updated = await res.json();
                  onGroupUpdated && onGroupUpdated(updated);
                } catch (err) {
                  console.error('group dp update err', err);
                  alert('Failed to update group photo');
                } finally {
                  e.target.value = '';
                }
              }}
            />
          </div>

          <div>
            <div 
              style={{
                ...styles.name,
                cursor: !activeChatUser.isGroup ? 'pointer' : 'default'
              }}
              onClick={() => {
                if (!activeChatUser.isGroup) {
                  setShowUserProfile(true);
                }
              }}
            >
              {activeChatUser.isGroup ? (
                editingName ? (
                  <form
                    onSubmit={async (ev) => {
                      ev.preventDefault();
                      const trimmed = newGroupName.trim();
                      if (!trimmed || !authToken) { setEditingName(false); return; }
                      try {
                        const res = await fetch(`${API_BASE_URL}/groups/update`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
                          body: JSON.stringify({ groupId: activeUser, name: trimmed })
                        });
                        if (!res.ok) throw new Error('Update group name failed');
                        const updated = await res.json();
                        onGroupUpdated && onGroupUpdated(updated);
                      } catch (err) {
                        console.error('group name update err', err);
                        alert('Failed to update group name');
                      } finally {
                        setEditingName(false);
                      }
                    }}
                    style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}
                  >
                    <input
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      placeholder={activeChatUser.name || 'Group name'}
                      style={{ border: '1px solid #ddd', borderRadius: 6, padding: '2px 6px', fontSize: 13 }}
                    />
                    <button type="submit" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#00a884', fontWeight: 600 }}>Save</button>
                    <button type="button" onClick={() => setEditingName(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>Cancel</button>
                  </form>
                ) : (
                  <>
                    {activeChatUser.name || 'Group'}
                    {String(activeChatUser.admin) === String(myId) && (
                      <button
                        title="Edit group name"
                        onClick={() => { setNewGroupName(activeChatUser.name || ''); setEditingName(true); }}
                        style={{ marginLeft: 8, background: 'transparent', border: 'none', cursor: 'pointer', color: '#00a884', fontWeight: 600 }}
                      >✎</button>
                    )}
                  </>
                )
              ) : (
                activeChatUser.fullName
              )}
            </div>
            <div style={styles.status}>
              {activeChatUser.isGroup ? (
                // show up to 3 member names and indicate your role if present
                (() => {
                  const names = (activeChatUser.members || [])
                    .slice(0, 3)
                    .map((m) => (m.user ? (m.user.fullName || m.user.username) : 'Member'))
                    .join(', ');

                  const myMember = (activeChatUser.members || []).find((m) => String(m.user?._id || m.user) === String(myId));
                  const roleSuffix = myMember ? (myMember.role === 'admin' ? ' • You (Admin)' : ' • You') : '';

                  return `${names}${(activeChatUser.members || []).length > 3 ? '…' : ''}${roleSuffix}`;
                })()
              ) : (
                typingUser === activeUser ? "typing…" : statusText
              )}
            </div>
          </div>
        </div>

        <div style={styles.headerRight}>
          <button
            style={styles.callBtn}
            onClick={onRequestGame}
            title="Game"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="currentColor"/>
              <g fill="white">
                <circle cx="7" cy="12" r="1"/>
                <circle cx="7" cy="9" r="1"/>
                <circle cx="7" cy="15" r="1"/>
                <circle cx="10" cy="12" r="1"/>
                <circle cx="17" cy="12" r="1"/>
                <circle cx="17" cy="9" r="1"/>
                <circle cx="17" cy="15" r="1"/>
                <circle cx="14" cy="12" r="1"/>
              </g>
            </svg>
          </button>
          {gameActive && (
            <button
              style={styles.callBtn}
              onClick={onShareGame}
            >
              📤
            </button>
          )}

          <button
            style={styles.callBtn}
            onClick={() => setCall("voice")}
            title="Voice Call"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
            </svg>
          </button>

          <button
            style={styles.callBtn}
            onClick={() => setCall("video")}
            title="Video Call"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
            </svg>
          </button>

          {activeChatUser?.isGroup && (
            <>
              <button
                style={styles.callBtn}
                title={"Leave Group"}
                onClick={async () => {
                  if (!confirm('Leave this group?')) return;
                  try {
                    const res = await fetch(`${API_BASE_URL}/groups/leave`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
                      body: JSON.stringify({ groupId: activeUser })
                    });
                    if (!res.ok) throw new Error('Leave group failed');
                    // After leave, rely on socket 'group:left' to update list; but we can navigate away immediately
                    onGroupUpdated && onGroupUpdated({ _id: activeUser, members: (activeChatUser.members || []).filter((m) => String(m.user?._id || m.user) !== String(myId)), isGroup: true });
                  } catch (err) {
                    console.error('leave group err', err);
                    alert('Failed to leave group');
                  }
                }}
              >🚪</button>
              {String(activeChatUser.admin) === String(myId) && (
                <button
                  style={styles.callBtn}
                  title={"Add Member"}
                  onClick={() => setManagingMembers(true)}
                >➕</button>
              )}
            </>
          )}

          {activeChatUser?.isGroup && activeChatUser?.admin === myId && (
            <button
              style={{ ...styles.callBtn, color: 'red' }}
              onClick={() => {
                if (!confirm('Delete this group? This cannot be undone.')) return;
                onDeleteGroup && onDeleteGroup(activeUser);
              }}
            >
              🗑️
            </button>
          )}
        </div>
      </div>

      <div style={styles.messages} ref={messagesRef}>
        {messages.map((msg, i) => {
          const dateLabel = formatDateLabel(msg.createdAt);
          const showDate = dateLabel !== lastDate;
          lastDate = dateLabel;

          return (
            <React.Fragment key={msg._id || i}>
              {showDate && (
                <div style={styles.dateRow}>
                  <span style={styles.dateBadge}>{dateLabel}</span>
                </div>
              )}

              <MessageBubble
                message={msg}
                isMine={String(msg.from) === String(myId)}
                isGroup={msg.type === 'group' || activeChatUser?.isGroup}
                sender={(msg.type === 'group' && activeChatUser?.members)
                  ? activeChatUser.members.find(m => String(m.user?._id || m.user) === String(msg.from))?.user
                  : null}
                onCopy={() => {
                  if (msg.text) {
                    navigator.clipboard.writeText(msg.text).then(() => {
                      console.log('Copied to clipboard');
                    }).catch(()=>{});
                  }
                }}
                onDelete={(forEveryone) => onDeleteMessage && onDeleteMessage(msg._id, forEveryone)}
                onForward={() => onForwardMessage && onForwardMessage(msg)}
              />
            </React.Fragment>
          );
        })}

        {typingUser === activeUser && (
          <div style={styles.typing}>typing…</div>
        )}

        <div ref={bottomRef} />
      </div>

      <form style={styles.inputBar} onSubmit={handleSend}>
        <button
          type="button"
          style={styles.emojiBtn}
          onClick={() => setShowEmoji(!showEmoji)}
          title="Emoji"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <circle cx="12" cy="12" r="10" fill="currentColor"/>
            <circle cx="9" cy="10" r="1.5" fill="white"/>
            <circle cx="15" cy="10" r="1.5" fill="white"/>
            <path d="M8 15 Q12 17 16 15" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
          </svg>
        </button>

        <button
          type="button"
          style={styles.attachBtn}
          onClick={() => fileInputRef.current.click()}
          title="Attach File"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
          </svg>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          hidden
          onChange={(e) => setSelectedFile(e.target.files[0])}
        />

        {/* Selected file preview */}
        {selectedFile && (
          <div style={styles.selectedFile}>
            <div style={styles.selectedMeta}>
              <div style={styles.selectedName}>{selectedFile.name}</div>
              <div style={styles.selectedSize}>{Math.round(selectedFile.size / 1024)} KB</div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedFile(null)}
              style={styles.removeFile}
            >
              ✕
            </button>
          </div>
        )}

        <input
          ref={inputRef}
          onChange={onTyping}
          placeholder="Type a message"
          style={styles.input}
        />

        <button
          type="button"
          style={{
            background: recording ? "#ff4444" : "#00a884",
            border: "none",
            borderRadius: 20,
            height: 40,
            width: 40,
            cursor: "pointer",
            color: "white",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "all 0.2s",
            flexShrink: 0
          }}
          onClick={toggleRecord}
          title={recording ? "Stop Recording" : "Start Recording"}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="white">
            <path d="M12 15c1.66 0 3-1.34 3-3V6c0-1.66-1.34-3-3-3S9 4.34 9 6v6c0 1.66 1.34 3 3 3z"/>
            <path d="M17 16.91c-1.48 1.46-3.51 2.36-5.7 2.36-2.02 0-3.8-.88-5.05-2.36M11 22h2v-2h-2z"/>
          </svg>
        </button>

        <button style={styles.send}>Send</button>

        {showEmoji && (
          <div style={styles.emojiBox}>
            <EmojiPicker
              onEmojiClick={(emoji) => {
                inputRef.current.value += emoji.emoji;
              }}
            />
          </div>
        )}
      </form>

      {managingMembers && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setManagingMembers(false)}>
          <div style={{ background: '#fff', borderRadius: 10, padding: 16, width: 380 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Add member</h3>
            <div style={{ maxHeight: 260, overflowY: 'auto' }}>
              {(contacts || []).filter((c) => !c.isGroup).map((c) => (
                <div key={c._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 16, background: '#ddd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{(c.fullName || c.username)?.[0]}</div>
                    <div>
                      <div style={{ fontWeight: 600 }}>{c.fullName || c.username}</div>
                      <div style={{ fontSize: 12, color: '#666' }}>{c.username || c._id}</div>
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      try {
                        const existing = (activeChatUser.members || []).map((m) => String(m.user?._id || m.user));
                        if (existing.includes(String(c._id))) { alert('Already a member'); return; }
                        // Attempt server-side update (if supported)
                        const res = await fetch(`${API_BASE_URL}/groups/update`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
                          body: JSON.stringify({ groupId: activeUser, members: [...existing, c._id] })
                        });
                        if (res.ok) {
                          const updated = await res.json();
                          onGroupUpdated && onGroupUpdated(updated);
                        } else {
                          // Fallback optimistic update if backend lacks members update
                          const optimistic = {
                            ...activeChatUser,
                            members: [...(activeChatUser.members || []), { user: { _id: c._id, fullName: c.fullName, profilePic: c.profilePic }, role: 'member' }]
                          };
                          onGroupUpdated && onGroupUpdated(optimistic);
                        }
                        setManagingMembers(false);
                      } catch (err) {
                        console.error('add member err', err);
                        alert('Failed to add member');
                      }
                    }}
                  >Add</button>
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'right' }}>
              <button onClick={() => setManagingMembers(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* User Profile Modal */}
      {showUserProfile && !activeChatUser?.isGroup && (
        <UserProfileModal
          userId={activeUser}
          onClose={() => setShowUserProfile(false)}
          currentUser={myId}
        />
      )}
    </div>
  );
}

const styles = {
  wrapper: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
    background: "#efeae2"
  },
  header: {
    height: 60,
    background: "#f0f2f5",
    display: "flex",
    alignItems: "center",
    padding: "0 16px",
    borderBottom: "1px solid #d1d7db",
    justifyContent: "space-between",
    flexShrink: 0
  },
  headerLeft: { display: "flex", alignItems: "center", gap: 12 },
  headerRight: { display: "flex", gap: 10 },
  callBtn: {
    background: "none",
    border: "none",
    fontSize: 20,
    cursor: "pointer"
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: "50%",
    background: "#25d366",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "bold"
  },
  avatarImg: { width: "100%", height: "100%", objectFit: "cover" },
  name: { fontWeight: 600, fontSize: 14, color: "#111b21" },
  status: { fontSize: 12, color: "#667781" },
  messages: {
    flex: 1,
    overflowY: "auto",
    padding: 16,
    backgroundImage:
      "url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')"
  },
  dateRow: { textAlign: "center", margin: "12px 0" },
  dateBadge: {
    background: "#fff",
    padding: "5px 12px",
    borderRadius: 8,
    fontSize: 12,
    color: "#54656f"
  },
  typing: {
    fontSize: 12,
    color: "#667781",
    marginLeft: 10,
    marginBottom: 6
  },
  inputBar: {
    height: 55,
    background: "#fff",
    display: "flex",
    alignItems: "center",
    padding: "4px 10px",
    borderTop: "1px solid #e5e5e5",
    position: "relative",
    gap: 10,
    boxShadow: "0 -2px 8px rgba(0,0,0,0.06)"
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    border: "1px solid #e5e5e5",
    padding: "0 16px",
    outline: "none",
    background: "#f0f2f5",
    fontSize: 14,
    transition: "all 0.2s",
    boxShadow: "none"
  },
  send: {
    height: 40,
    padding: "0 20px",
    borderRadius: 20,
    border: "none",
    background: "#00a884",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 600,
    transition: "all 0.2s"
  },
  emojiBtn: {
    background: "transparent",
    border: "none",
    fontSize: 20,
    cursor: "pointer",
    color: "#333",
    padding: "4px 8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.2s",
    minWidth: 32,
    height: 32
  },
  attachBtn: {
    background: "transparent",
    border: "none",
    fontSize: 18,
    cursor: "pointer",
    color: "#8696a0",
    padding: "4px 8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.2s",
    minWidth: 36,
    height: 36
  },
  emojiBox: {
    position: "absolute",
    bottom: 70,
    left: 10,
    zIndex: 1000
  },

  /* selected file preview */
  selectedFile: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    background: "#fff",
    padding: "8px 12px",
    borderRadius: 8,
    border: "1px solid #e6e6e6",
    marginRight: 8
  },

  selectedMeta: {
    display: "flex",
    flexDirection: "column",
    gap: 2
  },

  selectedName: { fontWeight: 600 },
  selectedSize: { fontSize: 12, color: "#666" },
  removeFile: { background: "transparent", border: "none", cursor: "pointer", fontSize: 16 },
  empty: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    color: "#667781",
    background: "#f0f2f5"
  }
};