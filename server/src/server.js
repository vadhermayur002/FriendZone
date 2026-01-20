require("dotenv").config();

/* ================= CORE IMPORTS ================= */
const express = require("express");
const http = require("http");
const cors = require("cors");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");

/* ================= MODELS ================= */
const User = require("./models/User");
const Message = require("./models/Message");
const Group = require("./models/Group");
const GameStats = require("./models/GameStats");

/* ================= ROUTES ================= */
const groupRoutes = require("./routes/group");
const gamesRoutes = require("./routes/games");

/* ================= GAME SYSTEM ================= */
const GameManager = require("./sockets/games/gameManager");
const StatsService = require("./services/statsService");
const TournamentManager = require("./sockets/games/tournamentManager");

/* ================= APP INIT ================= */
const app = express();
const server = http.createServer(app);

/* ================= MIDDLEWARE ================= */
app.use(cors({
  origin: '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use("/uploads", express.static("uploads"));

/* ================= PORT ================= */
const PORT = process.env.PORT || 3000;

/* ================= DATABASE ================= */
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => {
    console.error("❌ MongoDB Error:", err);
    process.exit(1);
  });

/* ================= FILE UPLOAD ================= */
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) =>
    cb(
      null,
      Date.now() +
        "-" +
        crypto.randomBytes(6).toString("hex") +
        path.extname(file.originalname)
    )
});
const upload = multer({ storage });

/* ================= HELPERS ================= */

function toObjectId(value) {
  if (!value) return null;
  if (typeof value === "object" && value._id) return value._id;
  return value;
}

function generateUserId() {
  return Math.floor(10000000000 + Math.random() * 90000000000).toString();
}

/* ================= MESSAGE ENCRYPTION ================= */

const ENC_KEY = crypto
  .createHash("sha256")
  .update(String(process.env.JWT_SECRET))
  .digest("base64")
  .substr(0, 32);

const IV = Buffer.alloc(16, 0);

function encrypt(text) {
  const cipher = crypto.createCipheriv("aes-256-cbc", ENC_KEY, IV);
  return cipher.update(text, "utf8", "hex") + cipher.final("hex");
}

function decrypt(text) {
  try {
    const decipher = crypto.createDecipheriv("aes-256-cbc", ENC_KEY, IV);
    return decipher.update(text, "hex", "utf8") + decipher.final("utf8");
  } catch {
    return text;
  }
}

/* ================= AUTH ================= */

app.post("/register", async (req, res) => {
  try {
    const { fullName, username, password } = req.body;
    console.log('REGISTER request body:', { fullName, username, passwordPresent: !!password });
    if (!fullName || !username || !password)
      return res.status(400).json({ error: "All fields required" });

    const exists = await User.findOne({ username });
    if (exists)
      return res.status(409).json({ error: "Username already exists" });

    const user = new User({
      fullName,
      username,
      userId: generateUserId()
    });

    await user.setPassword(password);
    await user.save();
    console.log('REGISTER: saved user', { username: user.username, id: user._id, hasPassword: !!user.password });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d"
    });

    res.json({
      token,
      mongoId: user._id,
      userId: user.userId,
      fullName: user.fullName,
      profilePic: user.profilePic
    });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({ error: "Register failed" });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    console.log('LOGIN attempt:', { username, passwordPresent: !!password });

    const user = await User.findOne({ username }).select('+password');
    if (!user) {
      console.log('LOGIN: user not found for', username);
      return res.status(404).json({ error: "User not found" });
    }

    console.log('LOGIN: user found. hasPasswordField:', !!user.password);

    let ok = false;
    try {
      ok = await user.checkPassword(password);
    } catch (pwErr) {
      console.log('LOGIN: password check error:', pwErr.message);
    }

    console.log('LOGIN: password check result:', ok);

    if (!ok)
      return res.status(401).json({ error: "Wrong password" });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d"
    });

    res.json({
      token,
      mongoId: user._id,
      userId: user.userId,
      fullName: user.fullName,
      profilePic: user.profilePic
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({ error: "Login failed" });
  }
});

/* ================= PROFILE PIC ================= */

app.post("/upload/profile-pic", upload.single("photo"), async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "No token" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const photoPath = `/uploads/${req.file.filename}`;

    await User.findByIdAndUpdate(decoded.id, {
      profilePic: photoPath
    });

    res.json({ profilePic: photoPath });
  } catch (err) {
    console.error("PROFILE UPLOAD ERROR:", err);
    res.status(500).json({ error: "Upload failed" });
  }
});

/* ================= ADVANCED FILE UPLOAD (ADDED) ================= */

app.post("/upload/file", upload.single("file"), (req, res) => {
  const file = req.file;
  if (!file) {
    console.error('UPLOAD ERROR: no file in request');
    return res.status(400).json({ error: 'No file uploaded' });
  }

  let type = "document";
  if (file.mimetype.startsWith("image")) type = "image";
  else if (file.mimetype.startsWith("video")) type = "video";
  else if (file.mimetype.startsWith("audio")) type = "audio";

  console.log('FILE UPLOADED:', { filename: file.filename, mimetype: file.mimetype, size: file.size });

  res.json({
    url: `/uploads/${file.filename}`,
    type,
    size: file.size,
    mimetype: file.mimetype,
    duration: null
  });
});

/* ================= USERS ================= */

app.get("/users/:myId", async (req, res) => {
  const users = await User.find(
    { _id: { $ne: req.params.myId } },
    "fullName username userId online lastSeen profilePic"
  );
  res.json(users);
});

/* ================= MESSAGE DELETE (FOR ME / FOR EVERYONE) ================= */
app.post('/messages/:id/delete', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No token' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;
    const { forEveryone } = req.body;

    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ error: 'Message not found' });

    // If delete for everyone, only sender can do it
    if (forEveryone) {
      if (String(msg.from) !== String(userId)) {
        return res.status(403).json({ error: 'Not allowed' });
      }
      msg.deletedForEveryone = true;
      await msg.save();

      console.log('DELETE FOR EVERYONE:', { messageId: msg._id, by: userId });

      // notify other participant
      const other = String(msg.from) === String(msg.to) ? null : String(msg.to);
      if (other) io.to(other).emit('message:deleted', { messageId: msg._id, by: userId, forEveryone: true });
      return res.json({ ok: true, messageId: msg._id, forEveryone: true });
    }

    // Delete for me: add user to deletedFor
    if (!msg.deletedFor) msg.deletedFor = [];
    if (!msg.deletedFor.includes(userId)) {
      msg.deletedFor.push(userId);
      await msg.save();
    }

    console.log('DELETE FOR ME:', { messageId: msg._id, by: userId });

    // notify sender (optional)
    const other = String(msg.from) === String(userId) ? String(msg.to) : String(msg.from);
    io.to(other).emit('message:deleted', { messageId: msg._id, by: userId, forEveryone: false });

    return res.json({ ok: true, messageId: msg._id, forEveryone: false });
  } catch (err) {
    console.error('DELETE MESSAGE ERROR:', err);
    res.status(500).json({ error: 'Delete failed' });
  }
});

/* ================= MESSAGE HISTORY ================= */

app.get("/messages/:me/:other", async (req, res) => {
  try {
    const meId = new mongoose.Types.ObjectId(req.params.me);
    const otherId = new mongoose.Types.ObjectId(req.params.other);

    const msgs = await Message.find({
      $or: [
        { from: meId, to: otherId },
        { from: otherId, to: meId }
      ]
    }).sort({ createdAt: 1 });

    const decrypted = msgs.map(m => ({
      ...m.toObject(),
      text: m.text ? decrypt(m.text) : ""
    }));

    res.json(decrypted);
  } catch (err) {
    console.error("MESSAGE HISTORY ERROR:", err);
    res.json([]);
  }
});

/* ================= GROUP ROUTES ================= */

app.use("/groups", groupRoutes);
app.use("/games", gamesRoutes);

/* ================= SOCKET.IO ================= */

const io = new Server(server, {
  cors: { 
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true,
    allowedHeaders: ["Content-Type"]
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true,
  pingInterval: 25000,
  pingTimeout: 60000,
  maxHttpBufferSize: 1e8
});

/* ===== SOCKET AUTH ===== */
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) throw new Error("No token");
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    next(new Error("Socket auth failed"));
  }
});

/* ===== ONLINE USERS ===== */
const onlineUsers = new Map();

/* ===== SOCKET ID MAP (used by group notifications) ===== */
const userSocketMap = new Map();

/* ===== ADDED: ACTIVE GAMES ===== */
const activeGames = new Map();

/* ===== ADDED: ACTIVE TOURNAMENTS ===== */
const activeTournaments = new Map();

function createEmptyBoard() {
  return ["", "", "", "", "", "", "", "", ""];
}

function symbolFor(game, playerId) {
  if (!game.players || game.players.length < 2) return null;
  return String(game.players[0]) === String(playerId) ? "X" : "O";
}

const winningLines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

function evaluateBoard(board) {
  for (const [a, b, c] of winningLines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  if (board.every((c) => c)) return "DRAW";
  return null;
}

/* ===== ADDED: ACTIVE CALLS (VOICE + VIDEO) ===== */
const activeCalls = new Map();

/* ================= SOCKET EVENTS ================= */

io.on("connection", async (socket) => {
  const mongoId = socket.user.id;
  socket.join(mongoId);
  console.log(`✅ [CONNECTED] User ${mongoId} joined room, socket: ${socket.id}`);

  // track socket id for quick notifications (group events, etc.)
  userSocketMap.set(mongoId, socket.id);

  const count = onlineUsers.get(mongoId) || 0;
  onlineUsers.set(mongoId, count + 1);

  if (count === 0) {
    await User.findByIdAndUpdate(mongoId, { online: true });
    io.emit("status", { id: mongoId, online: true });
  }

  // Deliver any pending messages that were stored while this user was offline
  (async () => {
    try {
      const pending = await Message.find({ to: mongoId, status: 'sent' });
      for (const pm of pending) {
        const outgoing = {
          ...pm.toObject(),
          text: pm.text ? decrypt(pm.text) : ''
        };

        // send message to the connected user
        io.to(mongoId).emit('msg', outgoing);

        // mark delivered on server and notify original sender
        pm.status = 'delivered';
        pm.deliveredAt = new Date();
        await pm.save();

        io.to(String(pm.from)).emit('delivered', { messageId: pm._id });
      }
    } catch (err) {
      console.error('Error delivering pending messages:', err);
    }
  })();

  /* ===== SEND MESSAGE (OPTIMIZED: INSTANT DELIVERY + NO DELAY) ===== */
  socket.on("msg", async ({ to, text, attachment, cid, forwarded }) => {
    try {
      if (!to) return;
      
      console.log(`📤 [MSG RECEIVED] from ${mongoId} to ${to}, cid: ${cid}`);
      
      const encryptedText = text ? encrypt(text) : "";

      // Create message in database immediately
      const msg = await Message.create({
        from: mongoId,
        to,
        text: encryptedText,
        attachment,
        status: "sent",
        forwarded: !!forwarded,
        createdAt: new Date()
      });

      const outgoingToSender = {
        ...msg.toObject(),
        text: encryptedText ? decrypt(encryptedText) : "",
        cid: cid || null  // Include cid for sender reconciliation
      };

      const outgoingToRecipient = {
        ...msg.toObject(),
        text: encryptedText ? decrypt(encryptedText) : ""
        // NO cid - recipient doesn't need it
      };

      // 1. Echo back to SENDER with cid for reconciliation (direct socket, NO delay)
      console.log(`📨 [ECHO TO SENDER] ${mongoId}`);
      socket.emit("msg", outgoingToSender);

      // 2. Check if recipient has ACTIVE socket connection
      const recipientSockets = io.sockets.adapter.rooms.get(String(to));
      const hasActiveRecipient = recipientSockets && recipientSockets.size > 0;
      console.log(`🔍 [RECIPIENT CHECK] to: ${to}, active: ${hasActiveRecipient}, sockets: ${recipientSockets ? recipientSockets.size : 0}`);

      // 3. Emit to recipient room WITHOUT cid
      console.log(`📬 [EMIT TO RECIPIENT ROOM] ${to}`);
      io.to(String(to)).emit("msg", outgoingToRecipient);

      // 4. If recipient is ACTIVE, mark delivered immediately and notify sender
      if (hasActiveRecipient) {
        msg.status = "delivered";
        msg.deliveredAt = new Date();
        await msg.save();
        
        console.log(`✅ [DELIVERED] ${msg._id}`);
        // Notify sender that message was delivered
        socket.emit("delivered", { messageId: msg._id });
      }
    } catch (err) {
      console.error("SEND MESSAGE ERROR:", err);
    }
  });

  /* ===== SEEN / BLUETICK FIX (IMPROVED) ===== */
  socket.on("seen", async ({ from }) => {
    try {
      if (!from) return;

      // Find all messages from `from` to `mongoId` that are not yet seen
      const msgs = await Message.find(
        { from, to: mongoId, status: { $ne: "seen" } },
        { _id: 1, status: 1 }
      ).lean();
      
      if (!msgs.length) {
        console.log('SEEN: No unseen messages', { from, to: mongoId });
        // Still notify sender (empty array = all seen)
        io.to(from).emit("seen", { messageIds: [], by: mongoId });
        return;
      }

      const messageIds = msgs.map((m) => m._id.toString());

      // Mark messages as seen in database
      await Message.updateMany(
        { from, to: mongoId, status: { $ne: "seen" } },
        { status: "seen", seenAt: new Date() }
      );

      // Notify SENDER that their messages were seen by recipient
      io.to(from).emit("seen", { messageIds, by: mongoId });
      console.log('SEEN MARKED:', { from, to: mongoId, count: messageIds.length });
    } catch (err) {
      console.error('SEEN handler error:', err);
    }
  });

  /* ================= TOURNAMENT SOCKET HANDLERS ================= */
  const tournamentHandlers = require("./sockets/tournament.socket");
  tournamentHandlers(io, socket, { mongoId, activeTournaments, activeGames });

  /* ================= GAME SYSTEM (ADDED) ================= */

  socket.on("game:request", ({ to, context }) => {
    try {
      if (!to) return;
      const payload = { from: mongoId, to, context: context || "direct" };
      io.to(to).emit("game:incoming", payload);
    } catch (err) {
      console.error('game:request error', err);
    }
  });

  socket.on("game:reject", ({ from }) => {
    try {
      if (!from) return;
      io.to(from).emit("game:reject", { by: mongoId });
    } catch (err) {
      console.error('game:reject error', err);
    }
  });

  socket.on("game:accept", ({ from, context, gameType = "tictactoe" }) => {
    try {
      if (!from) return;
      
      // Validate game type
      if (!GameManager.isValidGameType(gameType)) {
        io.to(from).emit("game:reject", { by: mongoId, reason: "Invalid game type" });
        return;
      }
      
      const gameId = crypto.randomUUID();
      const players = [mongoId, from];
      const game = GameManager.initializeGame(gameId, gameType, players);
      
      activeGames.set(gameId, game);

      socket.join(gameId);
      io.to(from).socketsJoin(gameId);

      io.to(gameId).emit("game:start", {
        ...GameManager.getGameState(game),
        playAgainRequests: undefined
      });
    } catch (err) {
      console.error('game:accept error', err);
    }
  });

  socket.on("game:move", ({ gameId, index, move, action }) => {
    try {
      const game = activeGames.get(gameId);
      if (!game) return;

      // Build move data based on game type
      const moveData = {};
      if (index !== undefined) moveData.index = index;
      if (move !== undefined) moveData.move = move;
      if (action !== undefined) moveData.action = action;

      const result = GameManager.handleMove(game, mongoId, moveData);
      if (result.error) {
        console.error("Move error:", result.error);
        return;
      }

      const updatedGame = result.game;
      activeGames.set(gameId, updatedGame);

      io.to(gameId).emit("game:update", {
        ...GameManager.getGameState(updatedGame),
        playAgainRequests: undefined
      });
    } catch (err) {
      console.error('game:move error', err);
    }
  });

  socket.on("game:playAgain", ({ gameId }) => {
    try {
      const game = activeGames.get(gameId);
      if (!game) return;
      if (!game.playAgainRequests) game.playAgainRequests = new Set();
      game.playAgainRequests.add(mongoId);

      if (game.playAgainRequests.size === 2) {
        const resetGame = GameManager.resetGame(game);
        game.playAgainRequests.clear();
        activeGames.set(gameId, resetGame);
        io.to(gameId).emit("game:update", {
          ...GameManager.getGameState(resetGame),
          playAgainRequests: undefined,
          restart: true
        });
      } else {
        io.to(gameId).emit("game:playAgainPending", { by: mongoId });
      }
    } catch (err) {
      console.error('game:playAgain error', err);
    }
  });

  socket.on("game:exit", ({ gameId, reason }) => {
    try {
      const game = activeGames.get(gameId);
      if (!game) return;
      
      // Record game stats if finished
      if (game.status === "finished" && game.winner) {
        StatsService.recordGameResult(
          game.players[0],
          game.players[1],
          game.gameType,
          game.winner
        ).catch(err => console.error("Error recording stats:", err));
      }
      
      activeGames.delete(gameId);
      io.to(gameId).emit("game:end", { by: mongoId, reason: reason || "exit" });
      io.in(gameId).socketsLeave(gameId);
    } catch (err) {
      console.error('game:exit error', err);
    }
  });

  /* ================= TYPING ================= */
  socket.on("typing", ({ to, from }) => {
    try {
      const sender = from || mongoId;
      if (!to) return;
      io.to(to).emit("typing", { from: sender });
    } catch (err) {
      console.error('TYPING handler error:', err);
    }
  });

  /* ================= UNIFIED CALL SIGNALING (VOICE + VIDEO) ================= */

  socket.on("call:start", ({ to, type }) => {
    activeCalls.set(mongoId, to);
    io.to(to).emit("call:incoming", { from: mongoId, type });
  });

  socket.on("call:accept", ({ to }) => {
    io.to(to).emit("call:accept", { from: mongoId });
  });

  socket.on("call:reject", ({ to }) => {
    activeCalls.delete(mongoId);
    io.to(to).emit("call:reject", { from: mongoId });
  });

  socket.on("call:offer", ({ to, offer }) => {
    io.to(to).emit("call:offer", { from: mongoId, offer });
  });

  socket.on("call:answer", ({ to, answer }) => {
    io.to(to).emit("call:answer", { from: mongoId, answer });
  });

  socket.on("call:ice", ({ to, candidate }) => {
    io.to(to).emit("call:ice", { from: mongoId, candidate });
  });

  socket.on("call:end", ({ to }) => {
    activeCalls.delete(mongoId);
    io.to(to).emit("call:end", { from: mongoId });
  });

  /* ================= GROUP SOCKETS ================= */
  socket.on('joinGroup', (groupId) => {
    try {
      if (!groupId) return;
      socket.join(groupId);
      console.log('joinGroup:', { user: mongoId, groupId });
    } catch (err) {
      console.error('joinGroup error:', err);
    }
  });

  socket.on('groupMsg', async ({ groupId, text, attachment, cid }) => {
    try {
      if (!groupId) return;

      const encryptedText = text ? encrypt(text) : '';

      const msg = await Message.create({
        from: mongoId,
        to: groupId,
        text: encryptedText,
        attachment,
        type: 'group',
        status: 'sent',
        createdAt: new Date()
      });

      const outgoingToSender = {
        ...msg.toObject(),
        text: encryptedText ? decrypt(encryptedText) : '',
        cid: cid || null  // Include cid for sender reconciliation
      };

      const outgoingToGroup = {
        ...msg.toObject(),
        text: encryptedText ? decrypt(encryptedText) : ''
        // NO cid for other group members
      };

      // Echo to sender for reconciliation (direct socket)
      socket.emit('groupMsg', outgoingToSender);

      // Check if group members are active
      const groupSockets = io.sockets.adapter.rooms.get(groupId);
      const hasActiveMembers = groupSockets && groupSockets.size > 0;

      // Emit to the group room WITHOUT cid (to all connected members)
      io.to(groupId).emit('groupMsg', outgoingToGroup);

      // Mark as delivered if any group members are online
      if (hasActiveMembers) {
        msg.status = 'delivered';
        msg.deliveredAt = new Date();
        await msg.save();
        socket.emit('delivered', { messageId: msg._id });
      }
    } catch (err) {
      console.error('groupMsg error:', err);
    }
  });

  /* ===== DISCONNECT ===== */
  socket.on("disconnect", async () => {
    activeCalls.delete(mongoId);

    // cleanup socket map if this socket was the current one for the user
    if (userSocketMap.get(mongoId) === socket.id) {
      userSocketMap.delete(mongoId);
    }

    for (const [gid, g] of activeGames) {
      if (g.players && g.players.some((p) => String(p) === String(mongoId))) {
        const other = g.players.find((p) => String(p) !== String(mongoId));
        activeGames.delete(gid);
        io.to(gid).emit("game:end", { by: mongoId, winner: other || null, reason: "disconnect" });
        io.in(gid).socketsLeave(gid);
      }
    }

    const c = onlineUsers.get(mongoId) || 1;

    if (c <= 1) {
      onlineUsers.delete(mongoId);
      await User.findByIdAndUpdate(mongoId, {
        online: false,
        lastSeen: new Date()
      });
      io.emit("status", { id: mongoId, online: false });
    } else {
      onlineUsers.set(mongoId, c - 1);
    }
  });
});

/* ================= START ================= */

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
  console.log(`📱 Mobile access: http://192.168.0.135:${PORT}`);
});

// Export io and userSocketMap so route handlers can send notifications
module.exports = { io, userSocketMap };

// Global error handlers to surface unexpected crashes during development
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION:', err);
});

process.on('unhandledRejection', (reason, p) => {
  console.error('UNHANDLED REJECTION at:', p, 'reason:', reason);
});
