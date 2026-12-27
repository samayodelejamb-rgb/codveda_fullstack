require("dotenv").config();

const http = require("http");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

const ROOMS = ["general", "engineering", "announcements"];
const MAX_HISTORY = 50;

// Capped per-room message history for memory efficiency
const roomHistory = Object.fromEntries(ROOMS.map((room) => [room, []]));

// Track connected sockets: socket.id -> { username, room }
const onlineUsers = new Map();

function getPresenceList() {
  const unique = new Map();
  for (const info of onlineUsers.values()) {
    unique.set(info.username.toLowerCase(), info);
  }
  return Array.from(unique.values());
}

function addToHistory(room, msg) {
  const list = roomHistory[room];
  list.push(msg);
  if (list.length > MAX_HISTORY) {
    list.shift();
  }
}

app.get("/", (req, res) => {
  res.status(200).json({
    message: "Codveda Real-Time WebSocket Server is running",
    rooms: ROOMS,
    onlineCount: getPresenceList().length,
  });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  socket.on("join_workspace", ({ username, room }) => {
    const cleanName = typeof username === "string" ? username.trim().slice(0, 24) : "";
    const targetRoom = ROOMS.includes(room) ? room : "general";

    if (!cleanName) {
      return socket.emit("error_notice", { message: "Username is required." });
    }

    onlineUsers.set(socket.id, { username: cleanName, room: targetRoom });

    // Join both the selected chat room and a private user-specific room
    socket.join(targetRoom);
    socket.join(`user:${cleanName.toLowerCase()}`);

    socket.emit("workspace_joined", {
      username: cleanName,
      room: targetRoom,
      rooms: ROOMS,
      history: roomHistory[targetRoom],
    });

    io.emit("presence_update", getPresenceList());

    socket.to(targetRoom).emit("notification", {
      id: `${Date.now()}-${Math.random()}`,
      kind: "system",
      title: "User joined",
      body: `${cleanName} joined #${targetRoom}`,
      timestamp: new Date().toISOString(),
    });
  });

  socket.on("switch_room", ({ room }) => {
    const current = onlineUsers.get(socket.id);
    if (!current || !ROOMS.includes(room) || current.room === room) return;

    socket.leave(current.room);
    socket.to(current.room).emit("user_stopped_typing", { username: current.username });

    current.room = room;
    socket.join(room);

    socket.emit("room_switched", {
      room,
      history: roomHistory[room],
    });

    io.emit("presence_update", getPresenceList());
  });

  socket.on("send_message", ({ text }) => {
    const current = onlineUsers.get(socket.id);
    if (!current) return;

    const cleanText = typeof text === "string" ? text.trim().slice(0, 1000) : "";
    if (!cleanText) return;

    const msg = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      room: current.room,
      sender: current.username,
      text: cleanText,
      timestamp: new Date().toISOString(),
    };

    addToHistory(current.room, msg);

    // Scoped broadcast only to members in this room
    io.to(current.room).emit("new_message", msg);

    // Detect @username mentions and push user-specific real-time notifications
    const mentions = new Set(
      (cleanText.match(/@([a-zA-Z0-9_-]+)/g) || []).map((m) => m.slice(1).toLowerCase())
    );
    for (const target of mentions) {
      if (target !== current.username.toLowerCase()) {
        io.to(`user:${target}`).emit("notification", {
          id: `${Date.now()}-${Math.random()}`,
          kind: "mention",
          title: `@Mention from ${current.username}`,
          body: `In #${current.room}: "${cleanText}"`,
          room: current.room,
          timestamp: new Date().toISOString(),
        });
      }
    }
  });

  socket.on("typing_start", () => {
    const current = onlineUsers.get(socket.id);
    if (!current) return;
    socket.to(current.room).emit("user_typing", { username: current.username });
  });

  socket.on("typing_stop", () => {
    const current = onlineUsers.get(socket.id);
    if (!current) return;
    socket.to(current.room).emit("user_stopped_typing", { username: current.username });
  });

  socket.on("send_direct_notification", ({ toUsername, message }) => {
    const current = onlineUsers.get(socket.id);
    if (!current || typeof toUsername !== "string" || typeof message !== "string") return;

    const cleanTarget = toUsername.trim().toLowerCase();
    const cleanMsg = message.trim().slice(0, 300);
    if (!cleanTarget || !cleanMsg) return;

    io.to(`user:${cleanTarget}`).emit("notification", {
      id: `${Date.now()}-${Math.random()}`,
      kind: "direct",
      title: `Direct alert from ${current.username}`,
      body: cleanMsg,
      timestamp: new Date().toISOString(),
    });

    socket.emit("notification", {
      id: `${Date.now()}-${Math.random()}`,
      kind: "sent",
      title: `Sent to ${toUsername}`,
      body: cleanMsg,
      timestamp: new Date().toISOString(),
    });
  });

  socket.on("disconnect", () => {
    const current = onlineUsers.get(socket.id);
    if (!current) return;

    onlineUsers.delete(socket.id);
    socket.to(current.room).emit("user_stopped_typing", { username: current.username });
    io.emit("presence_update", getPresenceList());
  });
});

server.listen(PORT, () => {
  console.log(`WebSocket + Express server running on http://localhost:${PORT}`);
});