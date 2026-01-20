import React, { useState, useEffect } from "react";
import { API_BASE_URL } from "../../config/api";

export default React.memo(function ChatList({
  chats,
  onlineUsers,
  activeUser,
  onSelect,
  onCreateGroup, // Prop to trigger group creation modal
  userContext    // Current logged-in user data
}) {
  const [searchTerm, setSearchTerm] = useState("");

  /* ================= SEARCH LOGIC (memoized) ================= */
  const filteredChats = React.useMemo(() => {
    if (!searchTerm.trim()) return chats || [];
    const lower = searchTerm.toLowerCase();
    return (chats || []).filter((c) => {
      const label = c.isGroup ? (c.name || "") : (c.fullName || c.username || "");
      return label.toLowerCase().includes(lower);
    });
  }, [searchTerm, chats]);

  return (
    <div style={styles.container}>
      {/* ================= HEADER & SEARCH ================= */}
      <div style={styles.headerSection}>
        <div style={styles.topRowHeader}>
          <h2 style={styles.headerTitle}>Chats</h2>
          <div style={styles.headerIcons}>
            {/* Create Group Button */}
            <button
              style={styles.actionBtn}
              onClick={onCreateGroup}
              title="New Group"
            >
              <svg viewBox="0 0 24 24" width="24" height="24">
                <path
                  fill="currentColor"
                  d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
                />
              </svg>
            </button>
            <button style={styles.actionBtn}>⋮</button>
          </div>
        </div>

        {/* Search Bar */}
        <div style={styles.searchWrapper}>
          <div style={styles.searchBar}>
            <span style={styles.searchIcon}>
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path
                  fill="currentColor"
                  d="M15.009 13.805h-.636l-.22-.219a5.184 5.184 0 0 0 1.256-3.386 5.207 5.207 0 1 0-5.207 5.208 5.183 5.183 0 0 0 3.385-1.255l.221.22v.635l4.004 3.999 1.194-1.194-3.997-4.008zm-4.808 0a3.605 3.605 0 1 1 0-7.21 3.605 3.605 0 0 1 0 7.21z"
                />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Search or start new chat"
              style={styles.searchInput}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* ================= CHAT LIST ================= */}
      <div style={styles.listArea}>
        {filteredChats.length > 0 ? (
          filteredChats.map((u) => {
            const isActive = activeUser === u._id;
            const isOnline = onlineUsers[u._id];
            const isGroup = u.isGroup || false;

            return (
              <div
                key={u._id}
                onClick={() => onSelect(u._id)}   // 🔥 IMPORTANT FIX
                style={{
                  ...styles.userRow,
                  backgroundColor: isActive ? "#f0f2f5" : "#fff"
                }}
              >
                {/* AVATAR */}
                <div style={styles.avatarWrap}>
                  <div style={styles.avatar}>
                    {u.profilePic ? (
                      <img
                        src={`${API_BASE_URL}${u.profilePic}`}
                        alt={isGroup ? u.name : (u.fullName || u.username)}
                        style={{
                          width: "100%",
                          height: "100%",
                          borderRadius: "50%",
                          objectFit: "cover"
                        }}
                      />
                    ) : isGroup ? (
                      <span style={styles.initials}>
                        {(u.name || "G").substring(0, 2).toUpperCase()}
                      </span>
                    ) : (
                      (u.fullName || u.username)?.[0]?.toUpperCase()
                    )}
                  </div>

                  {!isGroup && isOnline && (
                    <span
                      style={{
                        ...styles.dot,
                        backgroundColor: "#25d366"
                      }}
                    />
                  )}
                </div>

                {/* TEXT AREA */}
                <div style={styles.textBox}>
                  <div style={styles.topRow}>
                    <div style={styles.name}>
                      {isGroup ? (u.name || 'Group') : (u.fullName || u.username)}
                    </div>
                    <div style={styles.time}>
                      {u.lastMessageTime
                        ? new Date(u.lastMessageTime).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit"
                          })
                        : ""}
                    </div>
                  </div>

                  <div style={styles.bottomRow}>
                    <div style={styles.preview}>
                      {u.isTyping
                        ? "typing..."
                        : u.lastMessage || "Tap to chat"}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div style={styles.noResult}>No chats found</div>
        )}
      </div>

      {/* ================= ARCHIVED ================= */}
      <div style={styles.archiveBar}>
        <span style={{ fontSize: 18 }}>📥</span>
        <span>Archived</span>
      </div>
    </div>
  );
  });

const styles = {
  container: {
    width: "100%",
    height: "100%",
    background: "#fff",
    display: "flex",
    flexDirection: "column",
    borderRight: "1px solid #ddd"
  },
  headerSection: {
    padding: "10px 16px",
    borderBottom: "1px solid #f0f2f5"
  },
  topRowHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "10px"
  },
  headerTitle: {
    fontSize: "22px",
    fontWeight: "700",
    margin: 0
  },
  headerIcons: {
    display: "flex",
    gap: "15px"
  },
  actionBtn: {
    background: "none",
    border: "none",
    cursor: "pointer"
  },
  searchWrapper: {
    marginTop: 6
  },
  searchBar: {
    background: "#f0f2f5",
    borderRadius: 8,
    display: "flex",
    alignItems: "center",
    padding: "6px 10px"
  },
  searchIcon: {
    marginRight: 6
  },
  searchInput: {
    flex: 1,
    border: "none",
    outline: "none",
    background: "none"
  },
  listArea: {
    flex: 1,
    overflowY: "auto"
  },
  userRow: {
    height: 72,
    display: "flex",
    alignItems: "center",
    padding: "0 14px",
    gap: 12,
    cursor: "pointer",
    borderBottom: "1px solid #f6f6f6"
  },
  avatarWrap: {
    position: "relative"
  },
  avatar: {
    width: 49,
    height: 49,
    borderRadius: "50%",
    background: "#dfe5e7",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 18
  },
  dot: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: "50%",
    border: "2px solid #fff"
  },
  textBox: {
    flex: 1,
    minWidth: 0
  },
  topRow: {
    display: "flex",
    justifyContent: "space-between"
  },
  name: {
    fontSize: 16,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis"
  },
  time: {
    fontSize: 12,
    color: "#667781"
  },
  bottomRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center"
  },
  preview: {
    fontSize: 13,
    color: "#667781",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    maxWidth: "80%"
  },
  noResult: {
    padding: 40,
    textAlign: "center",
    color: "#8696a0"
  },
  archiveBar: {
    padding: "15px 16px",
    display: "flex",
    gap: 10,
    borderTop: "1px solid #f0f2f5"
  }
};
