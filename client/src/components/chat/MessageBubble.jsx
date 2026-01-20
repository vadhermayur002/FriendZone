import React, { useState } from "react";
import ConfirmModal from "../modals/ConfirmModal";
import { API_BASE_URL } from "../../config/api";

/*
  MessageBubble – WhatsApp Style (EXTENDED & SAFE)
  ✔ Text message
  ✔ Emoji-only message
  ✔ Image preview
  ✔ Video preview
  ✔ File download
  ✔ Single / Double / Blue tick
  ✔ Time ALWAYS visible
  ✔ Safe fallback for refresh / socket delay
  ✔ Game history and system messages
*/

export default function MessageBubble({ message, isMine, isGroup, sender, onCopy, onDelete, onForward }) {
  /* ================= SAFE TIME ================= */

  function getMessageTime() {
    const date =
      message.createdAt ||
      message.sentAt ||
      message.updatedAt ||
      Date.now();

    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  /* ================= TICK LOGIC ================= */

  function renderTicks() {
    if (!isMine) return null;

    if (!message.status || message.status === "sent") {
      return <span style={styles.tick}>✔</span>;
    }

    if (message.status === "delivered") {
      return <span style={styles.tick}>✔✔</span>;
    }

    if (message.status === "seen") {
      return (
        <span style={{ ...styles.tick, color: "#34b7f1" }}>
          ✔✔
        </span>
      );
    }

    return null;
  }

  /* ================= DELETE FOR EVERYONE ================= */

  if (message.deletedForEveryone) {
    return (
      <div
        style={{
          ...styles.bubble,
          ...(isMine ? styles.mine : styles.theirs),
          fontStyle: "italic",
          color: "#666"
        }}
      >
        🚫 This message was deleted
      </div>
    );
  }

  /* ================= MESSAGE MENU (copy/forward/delete) ================= */
  function Menu({ onClose, onRequestDeleteForEveryone }) {
    return (
      <div style={styles.menu}>
        <button style={styles.menuBtn} onClick={() => { console.log('menu: copy', message._id); onCopy && onCopy(); onClose && onClose(); }}>Copy</button>
        <button style={styles.menuBtn} onClick={() => { console.log('menu: forward', message._id); onForward && onForward(); onClose && onClose(); }}>Forward</button>
        <button style={styles.menuBtn} onClick={() => { console.log('menu: delete for me', message._id); onDelete && onDelete(false); onClose && onClose(); }}>Delete for me</button>
        {isMine && <button style={styles.menuBtn} onClick={() => { console.log('menu: request delete for everyone', message._id); onRequestDeleteForEveryone && onRequestDeleteForEveryone(); onClose && onClose(); }}>Delete for everyone</button>}
      </div>
    );
  }

  /* ================= STATE & MESSAGE TYPE ================= */

  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isSystemMessage = message.type === 'gameHistory' || message.type === 'gameExit' || message.isSystemMessage;

  /* ================= FILE / MEDIA RENDER ================= */

  function renderContent() {
    /* GAME HISTORY / SYSTEM MESSAGE */
    if (isSystemMessage) {
      return (
        <div style={styles.systemMessage}>
          {message.text}
        </div>
      );
    }

    /* IMAGE */
    if (message.file && message.file.type?.startsWith("image")) {
      const src = message.file.url
        ? (message.file.url.startsWith("http") ? message.file.url : `${API_BASE_URL}${message.file.url}`)
        : `${API_BASE_URL}/uploads/${message.file.name}`;

      return (
        <img
          src={src}
          alt="sent"
          style={styles.image}
        />
      );
    }

    /* VIDEO */
    if (message.file && message.file.type?.startsWith("video")) {
      const src = message.file.url
        ? (message.file.url.startsWith("http") ? message.file.url : `${API_BASE_URL}${message.file.url}`)
        : `${API_BASE_URL}/uploads/${message.file.name}`;

      return (
        <video
          src={src}
          controls
          style={styles.video}
        />
      );
    }

    /* AUDIO */
    if (message.file && message.file.type?.startsWith("audio")) {
      const src = message.file.url
        ? (message.file.url.startsWith("http") ? message.file.url : `${API_BASE_URL}${message.file.url}`)
        : `${API_BASE_URL}/uploads/${message.file.name}`;

      return (
        <div style={styles.audioCard}>
          <audio src={src} controls style={styles.audio} />
          {message.file.size && (
            <div style={styles.fileSizeSmall}>{Math.round(message.file.size / 1024)} KB</div>
          )}
          <button style={styles.deleteAudioBtn} onClick={() => onDelete && onDelete(false)} title="Delete voice note">🗑️</button>
        </div>
      );
    }

    /* OTHER FILE (card-like) */
    if (message.file) {
      const url = message.file.url
        ? (message.file.url.startsWith("http") ? message.file.url : `${API_BASE_URL}${message.file.url}`)
        : `${API_BASE_URL}/uploads/${message.file.name}`;

      return (
        <div style={styles.fileCard}>
          {message.forwarded && <div style={styles.forwarded}>Forwarded</div>}
          <div style={styles.fileRow}>
            <div style={styles.fileIcon}>📦</div>
            <div style={styles.fileMeta}>
              <div style={styles.fileName}>{message.file.name}</div>
              {message.file.size && (
                <div style={styles.fileSize}>{(message.file.size / 1024).toFixed(0)} KB</div>
              )}
            </div>
          </div>

          <div style={styles.fileActions}>
            <a href={url} target="_blank" rel="noreferrer" style={styles.openLink}>Open</a>
            <a href={url} download style={styles.saveLink}>Save as...</a>
          </div>
        </div>
      );
    }

    /* TEXT / EMOJI */
    return <div style={styles.text}>{message.text}</div>;
  }

  /* ================= RENDER ================= */

  return (
    <div
      style={{
        ...styles.bubble,
        ...(isSystemMessage ? { margin: '12px auto', maxWidth: '80%' } : (isMine ? styles.mine : styles.theirs)),
        position: 'relative'
      }}
    >
      {!isSystemMessage && (
        <div style={styles.menuTrigger}>
          <button style={styles.menuIcon} onClick={(e) => { e.stopPropagation(); setMenuOpen((s) => !s); }}>⋯</button>
          {menuOpen && (
            <div className="msg-menu"><Menu onClose={() => setMenuOpen(false)} onRequestDeleteForEveryone={() => setConfirmOpen(true)} /></div>
          )}

        {confirmOpen && (
          <ConfirmModal
            open={confirmOpen}
            title="Delete message for everyone?"
            message="This will remove the message for everyone in this chat. Are you sure?"
            onCancel={() => setConfirmOpen(false)}
            onConfirm={() => {
              setConfirmOpen(false);
              setMenuOpen(false);
              onDelete && onDelete(true);
            }}
          />
        )}
        </div>
      )}

      {/* Show sender in group chats */}
      {isGroup && !isMine && !isSystemMessage && sender && sender.fullName && (
        <div style={{ fontSize: 12, color: '#4a4a4a', marginBottom: 6 }}>{sender.fullName}</div>
      )}

      {renderContent()}

      {!isSystemMessage && (
        <div style={styles.meta}>
          <span>{getMessageTime()}</span>
          {renderTicks()}
        </div>
      )}
    </div>
  );
}

/* ================= STYLES ================= */

const styles = {
  bubble: {
    maxWidth: "65%",
    padding: "8px 10px",
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    marginBottom: 6,
    fontSize: 14,
    wordBreak: "break-word",
    display: "flex",
    flexDirection: "column",
    gap: 4
  },

  mine: {
    background: "#dcf8c6",
    marginLeft: "auto",
    borderTopRightRadius: 0
  },

  theirs: {
    background: "#fff",
    marginRight: "auto",
    borderTopLeftRadius: 0
  },

  text: {
    whiteSpace: "pre-wrap"
  },

  systemMessage: {
    maxWidth: "100%",
    padding: "10px 14px",
    borderRadius: "12px",
    background: "#f0f0f0",
    color: "#333",
    textAlign: "center",
    fontSize: "13px",
    fontWeight: "500",
    margin: "8px auto"
  },

  image: {
    maxWidth: "100%",
    borderRadius: 6
  },

  video: {
    maxWidth: "100%",
    borderRadius: 6
  },

  fileCard: {
    background: "#fff",
    borderRadius: 12,
    padding: 12,
    boxShadow: "0 6px 12px rgba(0,0,0,0.06)",
    display: "flex",
    flexDirection: "column",
    gap: 8,
    maxWidth: 300
  },

  forwarded: {
    fontSize: 11,
    color: "#666",
    fontStyle: "italic",
    marginBottom: 4
  },

  fileRow: {
    display: "flex",
    gap: 10,
    alignItems: "center"
  },

  fileIcon: {
    width: 44,
    height: 44,
    borderRadius: 8,
    background: "#eef6f4",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 20
  },

  fileMeta: {
    display: "flex",
    flexDirection: "column",
    gap: 4
  },

  fileName: {
    fontWeight: 600
  },

  fileSize: {
    fontSize: 12,
    color: "#666"
  },

  audioCard: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    maxWidth: 320,
    position: "relative"
  },

  audio: {
    width: "100%",
    borderRadius: 6
  },

  deleteAudioBtn: {
    position: "absolute",
    right: 8,
    top: 8,
    background: "rgba(0,0,0,0.5)",
    border: "none",
    borderRadius: "50%",
    width: 28,
    height: 28,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 14,
    transition: "background 0.2s"
  },

  fileSizeSmall: {
    fontSize: 11,
    color: "#666"
  },

  fileActions: {
    display: "flex",
    gap: 8,
    justifyContent: "flex-end"
  },

  openLink: {
    color: "#0b93f6",
    textDecoration: "none",
    fontWeight: 600,
    fontSize: 13
  },

  saveLink: {
    color: "#0b93f6",
    textDecoration: "none",
    fontSize: 13
  },

  file: {
    color: "#0b93f6",
    textDecoration: "none",
    fontWeight: 500
  },

  meta: {
    fontSize: 10,
    color: "#555",
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 4
  },

  tick: {
    fontSize: 10
  },

  /* message menu */
  menuTrigger: {
    position: 'absolute',
    top: 6,
    right: 6
  },

  menuIcon: {
    background: 'transparent',
    border: 'none',
    fontSize: 18,
    cursor: 'pointer'
  },

  menu: {
    position: 'absolute',
    top: 22,
    right: 6,
    background: '#fff',
    border: '1px solid #e6e6e6',
    boxShadow: '0 6px 12px rgba(0,0,0,0.08)',
    borderRadius: 8,
    padding: 6,
    zIndex: 1000,
    minWidth: 140,
    display: 'flex',
    flexDirection: 'column',
  },

  menuBtn: {
    background: 'transparent',
    border: 'none',
    padding: '6px 12px',
    fontSize: 13,
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background 0.2s',
    borderRadius: 4,
  }
};
