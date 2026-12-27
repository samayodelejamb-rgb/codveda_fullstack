import { useEffect, useRef, useState } from "react";
import JoinScreen from "./components/JoinScreen";
import { socket } from "./socket";

const AVATAR_COLORS = ["#0d9488", "#4f46e5", "#db2777", "#d97706", "#059669", "#2563eb"];

function avatarColor(name) {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function App() {
  const [session, setSession] = useState(null); // { username, room }
  const [rooms, setRooms] = useState(["general", "engineering", "announcements"]);
  const [connected, setConnected] = useState(false);

  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);

  const [draft, setDraft] = useState("");
  const [pingTarget, setPingTarget] = useState(null);
  const [pingMessage, setPingMessage] = useState("");

  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    function onConnect() {
      setConnected(true);
    }

    function onDisconnect() {
      setConnected(false);
    }

    function onWorkspaceJoined({ username, room, rooms: serverRooms, history }) {
      setSession({ username, room });
      setRooms(serverRooms);
      setMessages(history);
      setTypingUsers([]);
    }

    function onRoomSwitched({ room, history }) {
      setSession((prev) => (prev ? { ...prev, room } : prev));
      setMessages(history);
      setTypingUsers([]);
    }

    function onNewMessage(msg) {
      setMessages((prev) => [...prev, msg]);
    }

    function onPresenceUpdate(users) {
      setOnlineUsers(users);
    }

    function onUserTyping({ username }) {
      setTypingUsers((prev) => (prev.includes(username) ? prev : [...prev, username]));
    }

    function onUserStoppedTyping({ username }) {
      setTypingUsers((prev) => prev.filter((u) => u !== username));
    }

    function onNotification(note) {
      setNotifications((prev) => [note, ...prev].slice(0, 20));

      if (note.kind === "direct" || note.kind === "mention") {
        setToasts((prev) => [...prev, note]);
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== note.id));
        }, 5000);
      }
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("workspace_joined", onWorkspaceJoined);
    socket.on("room_switched", onRoomSwitched);
    socket.on("new_message", onNewMessage);
    socket.on("presence_update", onPresenceUpdate);
    socket.on("user_typing", onUserTyping);
    socket.on("user_stopped_typing", onUserStoppedTyping);
    socket.on("notification", onNotification);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("workspace_joined", onWorkspaceJoined);
      socket.off("room_switched", onRoomSwitched);
      socket.off("new_message", onNewMessage);
      socket.off("presence_update", onPresenceUpdate);
      socket.off("user_typing", onUserTyping);
      socket.off("user_stopped_typing", onUserStoppedTyping);
      socket.off("notification", onNotification);
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleJoin({ username, room }) {
    if (!socket.connected) {
      socket.connect();
    }
    socket.emit("join_workspace", { username, room });
  }

  function handleSwitchRoom(room) {
    if (session?.room === room) return;
    socket.emit("switch_room", { room });
  }

  function stopTypingNow() {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (isTypingRef.current) {
      isTypingRef.current = false;
      socket.emit("typing_stop");
    }
  }

  function handleDraftChange(e) {
    const val = e.target.value;
    setDraft(val);

    if (!val.trim()) {
      stopTypingNow();
      return;
    }

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit("typing_start");
    }

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.emit("typing_stop");
    }, 1500);
  }

  function handleSendMessage(e) {
    e.preventDefault();
    if (!draft.trim()) return;

    socket.emit("send_message", { text: draft });
    setDraft("");
    stopTypingNow();
  }

  function handleSendPing(e) {
    e.preventDefault();
    if (!pingTarget || !pingMessage.trim()) return;

    socket.emit("send_direct_notification", {
      toUsername: pingTarget,
      message: pingMessage,
    });
    setPingTarget(null);
    setPingMessage("");
  }

  function handleLeave() {
    stopTypingNow();
    socket.disconnect();
    setSession(null);
    setMessages([]);
    setNotifications([]);
  }

  if (!session) {
    return <JoinScreen onJoin={handleJoin} />;
  }

  return (
    <>
      {/* Live Floating Toast Notifications */}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <div>
              <strong>{t.title}</strong>
              <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "#cbd5e1" }}>
                {t.body}
              </p>
            </div>
            <button
              type="button"
              aria-label="Dismiss alert"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="workspace">
        {/* Left Sidebar: Channels & Online Presence */}
        <aside className="sidebar">
          <div className="ws-header">
            <h2>PulseChat</h2>
            <span className={`conn-pill ${connected ? "" : "conn-pill--off"}`}>
              <span className="pulse-dot" />
              {connected ? "Live" : "Offline"}
            </span>
          </div>

          <div>
            <p className="section-label">Channels</p>
            <div className="channel-list">
              {rooms.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`channel-btn ${session.room === r ? "channel-btn--active" : ""}`}
                  onClick={() => handleSwitchRoom(r)}
                >
                  <span># {r}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="section-label">Online ({onlineUsers.length})</p>
            <div className="user-list">
              {onlineUsers.map((u) => {
                const isSelf = u.username.toLowerCase() === session.username.toLowerCase();
                return (
                  <div key={u.username} className="user-row">
                    <div className="user-id">
                      <span
                        className="avatar"
                        style={{ background: avatarColor(u.username) }}
                      >
                        {u.username[0].toUpperCase()}
                      </span>
                      <div style={{ minInlineSize: 0 }}>
                        <div className="user-name">
                          {u.username} {isSelf ? "(you)" : ""}
                        </div>
                        <div className="user-room">in #{u.room}</div>
                      </div>
                    </div>

                    {!isSelf && (
                      <button
                        type="button"
                        className="ping-btn"
                        onClick={() => setPingTarget(u.username)}
                      >
                        Ping
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {pingTarget && (
            <form className="ping-box" onSubmit={handleSendPing}>
              <strong style={{ fontSize: "0.85rem" }}>Direct alert to {pingTarget}</strong>
              <input
                type="text"
                placeholder="Type a private alert..."
                value={pingMessage}
                onChange={(e) => setPingMessage(e.target.value)}
                required
              />
              <div className="ping-actions">
                <button type="submit" style={{ background: "#14b8a6", color: "#fff" }}>
                  Send
                </button>
                <button
                  type="button"
                  style={{ background: "#334155", color: "#fff" }}
                  onClick={() => {
                    setPingTarget(null);
                    setPingMessage("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <button
            type="button"
            className="ping-btn"
            style={{ marginBlockStart: "auto", padding: "0.55rem" }}
            onClick={handleLeave}
          >
            Leave Workspace
          </button>
        </aside>

        {/* Center: Live Room Messages */}
        <main className="chat-stage">
          <header className="chat-topbar">
            <div>
              <h1># {session.room}</h1>
              <small>Tip: type @username in chat to send an instant user-specific alert</small>
            </div>
            <small>Signed in as <strong>{session.username}</strong></small>
          </header>

          <div className="messages-scroll">
            {messages.length === 0 ? (
              <div className="empty-chat">
                <p>No messages in #{session.room} yet. Say hello to test real-time WebSockets!</p>
              </div>
            ) : (
              messages.map((m) => {
                const isSelf = m.sender.toLowerCase() === session.username.toLowerCase();
                return (
                  <div key={m.id} className={`msg-row ${isSelf ? "msg-row--self" : ""}`}>
                    <span
                      className="avatar"
                      style={{ background: avatarColor(m.sender) }}
                    >
                      {m.sender[0].toUpperCase()}
                    </span>
                    <div className="msg-bubble">
                      <div className="msg-meta">
                        <strong>{m.sender}</strong>
                        <span>{formatTime(m.timestamp)}</span>
                      </div>
                      <p className="msg-text">{m.text}</p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="typing-bar" aria-live="polite">
            {typingUsers.length > 0 && (
              <span>
                {typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing...
              </span>
            )}
          </div>

          <form className="composer" onSubmit={handleSendMessage}>
            <input
              type="text"
              placeholder={`Message #${session.room}...`}
              value={draft}
              onChange={handleDraftChange}
            />
            <button type="submit">Send</button>
          </form>
        </main>

        {/* Right Rail: Live User-Specific & Room Notifications */}
        <aside className="alerts-rail" aria-label="Notifications">
          <div className="ws-header">
            <h2 style={{ fontSize: "1rem" }}>Live Alerts ({notifications.length})</h2>
            {notifications.length > 0 && (
              <button
                type="button"
                className="ping-btn"
                onClick={() => setNotifications([])}
              >
                Clear
              </button>
            )}
          </div>

          <div className="alert-list">
            {notifications.length === 0 ? (
              <p style={{ color: "#94a3b8", fontSize: "0.86rem" }}>
                User-specific pings, @mentions, and room joins appear here in real time.
              </p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className={`alert-card alert-card--${n.kind}`}>
                  <strong>{n.title}</strong>
                  <p>{n.body}</p>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </>
  );
}