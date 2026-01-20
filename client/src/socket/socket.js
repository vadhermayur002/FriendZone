import { io } from "socket.io-client";
import { API_BASE_URL } from "../config/api";

let socket = null;
let currentToken = null;

/* ================= CALLBACKS ================= */
let onSeenCallback = null;
let onDeliveredCallback = null;

/* =====================================================
   CONNECT SOCKET (SINGLE INSTANCE – SAFE)
===================================================== */
export function connectSocket(token) {
  if (!token) return null;

  if (socket && currentToken !== token) {
    cleanupListeners();
    socket.disconnect();
    socket = null;
  }

  if (!socket) {
    currentToken = token;

    socket = io(API_BASE_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      rejectUnauthorized: false
    });

    /* ================= CORE ================= */
    socket.on("connect", () => {
      console.log("✅ Socket connected:", socket.id);
    });

    socket.on("disconnect", (reason) => {
      console.log("⚠️ Socket disconnected:", reason);
    });

    socket.on("connect_error", (err) => {
      console.error("❌ Socket error:", err.message);
    });

    /* ================= MESSAGE FLOW ================= */

    socket.on("delivered", ({ messageId }) => {
      console.log("📬 Delivered:", messageId);
      if (onDeliveredCallback) {
        onDeliveredCallback(messageId);
      }
    });

    socket.on("seen", ({ messageId }) => {
      console.log("🔵 Seen:", messageId);
      if (onSeenCallback) {
        onSeenCallback(messageId);
      }
    });

    /* ================= TYPING ================= */
    socket.on("typing", ({ from }) => {
      console.log("✍️ Typing from:", from);
    });

    /* ================= GROUP ================= */
    socket.on("groupMsg", (msg) => {
      console.log("👥 Group message:", msg);
    });
  }

  return socket;
}

/* =====================================================
   REGISTER LISTENERS (VERY IMPORTANT)
===================================================== */

export function onMessageSeen(cb) {
  onSeenCallback = cb;
}

export function onMessageDelivered(cb) {
  onDeliveredCallback = cb;
}

/* =====================================================
   CLEANUP
===================================================== */
function cleanupListeners() {
  if (!socket) return;

  socket.off("connect");
  socket.off("disconnect");
  socket.off("connect_error");
  socket.off("delivered");
  socket.off("seen");
  socket.off("typing");
  socket.off("groupMsg");
}

/* =====================================================
   EMIT HELPERS
===================================================== */

export function sendMessage({ to, text }) {
  if (!socket || !to || !text) return;
  socket.emit("msg", { to, text });
}

export function emitTyping(to) {
  if (!socket || !to) return;
  socket.emit("typing", { to });
}

export function emitSeen(fromUserId) {
  if (!socket || !fromUserId) return;
  socket.emit("seen", { from: fromUserId });
}

/* ================= GROUP ================= */

export function joinGroup(groupId) {
  if (!socket || !groupId) return;
  socket.emit("joinGroup", groupId);
}

export function sendGroupMessage({ groupId, text }) {
  if (!socket || !groupId || !text) return;
  socket.emit("groupMsg", { groupId, text });
}

/* =====================================================
   DISCONNECT
===================================================== */
export function disconnectSocket() {
  if (socket) {
    cleanupListeners();
    socket.disconnect();
    socket = null;
    currentToken = null;
    console.log("🔌 Socket manually disconnected");
  }
}
