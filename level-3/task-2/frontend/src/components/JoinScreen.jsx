import { useState } from "react";

const ROOMS = ["general", "engineering", "announcements"];

export default function JoinScreen({ onJoin }) {
  const [username, setUsername] = useState("");
  const [room, setRoom] = useState("general");

  function handleSubmit(e) {
    e.preventDefault();
    if (!username.trim()) return;
    onJoin({ username: username.trim(), room });
  }

  return (
    <main className="join-shell">
      <section className="join-card">
        <span className="brand-badge">⚡ Live WebSockets · Socket.io</span>
        <h1>Join PulseChat</h1>
        <p>
          Pick a display name and starting channel. Open a second browser tab to test
          live chat, typing indicators, and direct user alerts!
        </p>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="username">Display Name</label>
            <input
              id="username"
              type="text"
              maxLength={24}
              placeholder="e.g. Sam"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>Starting Channel</label>
            <div className="room-pills">
              {ROOMS.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`room-pill ${room === r ? "room-pill--active" : ""}`}
                  onClick={() => setRoom(r)}
                >
                  # {r}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn-primary">
            Enter Workspace
          </button>
        </form>
      </section>
    </main>
  );
}