import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import socket from "../socket/socket";
import "./ChatRoom.css";

export default function ChatRoom() {
  const { roomId } = useParams();
  const currentUsername = localStorage.getItem("username") || "Anonymous";
  const roomPassword = localStorage.getItem("password");

  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [users, setUsers] = useState([]);
  const myUsernameRef = useRef(currentUsername);
  const messagesEndRef = useRef(null);
  const hasLoadedRef = useRef(false);
  const bgCanvasRef = useRef(null);

  // PairCode cosmic starfield & nebula background animation
  useEffect(() => {
    const cv = bgCanvasRef.current;
    if (!cv) return;
    const c = cv.getContext("2d");
    let w = 0;
    let h = 0;
    let rafId = 0;
    let disposed = false;

    const resize = () => {
      const rect = cv.parentElement?.getBoundingClientRect();
      w = rect ? rect.width : window.innerWidth;
      h = rect ? rect.height : window.innerHeight;
      const r = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = w * r;
      cv.height = h * r;
      c.setTransform(r, 0, 0, r, 0, 0);
    };

    window.addEventListener("resize", resize);
    resize();

    const stars = Array.from({ length: 120 }, () => [
      Math.random(),
      Math.random(),
      Math.random() * 1.4 + 0.3,
      Math.random() * 6,
    ]);

    const blobs = [
      [0.78, 0.25, "124,58,237"],
      [0.22, 0.78, "79,70,229"],
      [0.85, 0.72, "192,80,220"],
    ].map(([x, y, col]) => {
      const o = document.createElement("canvas");
      o.width = o.height = 256;
      const k = o.getContext("2d");
      const q = k.createRadialGradient(128, 128, 0, 128, 128, 128);
      q.addColorStop(0, `rgba(${col}, 0.18)`);
      q.addColorStop(1, `rgba(${col}, 0)`);
      k.fillStyle = q;
      k.fillRect(0, 0, 256, 256);
      return [x, y, o];
    });

    const draw = (ms) => {
      if (disposed) return;
      const t = ms / 1000;
      c.clearRect(0, 0, w, h);
      c.globalCompositeOperation = "lighter";

      blobs.forEach(([x, y, o], i) => {
        const R = Math.max(w, h) * 0.26;
        c.drawImage(
          o,
          (x + Math.sin(t * 0.16 + i * 2) * 0.06) * w - R,
          (y + Math.cos(t * 0.13 + i) * 0.07) * h - R,
          R * 2,
          R * 2
        );
      });

      stars.forEach(([x, y, r, p]) => {
        c.fillStyle = `rgba(220, 210, 255, ${0.22 + 0.6 * Math.abs(Math.sin(t * 1.2 + p))})`;
        c.beginPath();
        c.arc(x * w, ((((y - t * 0.005 * r) % 1) + 1) % 1) * h, r, 0, 7);
        c.fill();
      });

      for (let j = 0; j < 4; j++) {
        c.strokeStyle = `rgba(150, 110, 255, ${0.04 + j * 0.01})`;
        c.beginPath();
        for (let x = 0; x <= w + 20; x += 24) {
          const y =
            h * 0.85 +
            j * 12 +
            Math.sin(x * 0.005 + t * 0.7 + j * 0.4) * 24 +
            Math.sin(x * 0.002 - t * 0.35) * 20;
          if (x) c.lineTo(x, y);
          else c.moveTo(x, y);
        }
        c.stroke();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Load from local storage
  useEffect(() => {
    if (!roomId || hasLoadedRef.current) return;
    const saved = localStorage.getItem(`chat_messages_${roomId}`);
    if (saved) {
      try {
        setMessages(JSON.parse(saved));
      } catch {
        setMessages([]);
      }
    }
    hasLoadedRef.current = true;
  }, [roomId]);

  // Save to local storage
  useEffect(() => {
    if (!roomId || !hasLoadedRef.current) return;
    localStorage.setItem(`chat_messages_${roomId}`, JSON.stringify(messages));
  }, [messages, roomId]);

  // Join room
  useEffect(() => {
    if (!roomId || !currentUsername) return;
    socket.emit("join-room", {
      roomId,
      password: roomPassword,
      username: currentUsername,
    });
  }, [roomId, currentUsername, roomPassword]);

  // Socket listener
  useEffect(() => {
    if (!roomId) return;

    const handleMessage = (msg) => {
      // Ensure time exists
      if (!msg.time) {
        msg.time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      }
      setMessages((prev) => [...prev, msg]);
    };

    const handleUserList = (userList) => {
      setUsers(userList || []);
    };

    socket.on("message", handleMessage);
    socket.on("user-list", handleUserList);

    return () => {
      socket.off("message", handleMessage);
      socket.off("user-list", handleUserList);
    };
  }, [roomId]);

  const sendMessage = () => {
    const text = inputValue.trim();
    if (!text) return;

    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    socket.emit("send-message", {
      text,
      username: myUsernameRef.current,
      time,
    });

    setInputValue("");
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const getInitial = (name) => (name ? name.charAt(0).toUpperCase() : "?");

  // Consistent avatar color generator
  const getAvatarColor = (name) => {
    const colors = [
      "#4f46e5", "#0ea5e9", "#10b981", "#f59e0b",
      "#ec4899", "#8b5cf6", "#14b8a6", "#f97316"
    ];
    let hash = 0;
    for (let i = 0; i < (name || "").length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <div className="cr-container">
      <canvas ref={bgCanvasRef} className="cr-bg-canvas" />
      {/* ── SIDEBAR ── */}
      <aside className="cr-sidebar">
        <div className="cr-sidebar-header">
          <div className="cr-sidebar-title-row">
            <span className="cr-badge-dot"></span>
            <h3 className="cr-sidebar-title">Active Members</h3>
          </div>
          <span className="cr-user-badge">{users.length} Online</span>
        </div>

        <div className="cr-user-list">
          {users.length === 0 ? (
            <div className="cr-user-empty">No other members online</div>
          ) : (
            users.map((user, idx) => {
              const isMe = user === myUsernameRef.current;
              return (
                <div key={idx} className={`cr-user-card ${isMe ? "cr-user-card-me" : ""}`}>
                  <div
                    className="cr-avatar"
                    style={{ backgroundColor: getAvatarColor(user) }}
                  >
                    {getInitial(user)}
                  </div>
                  <div className="cr-user-info">
                    <span className="cr-user-name">
                      {user} {isMe && <span className="cr-me-tag">(You)</span>}
                    </span>
                    <span className="cr-status-text">Online</span>
                  </div>
                  <span className="cr-online-indicator"></span>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* ── CHAT MAIN AREA ── */}
      <main className="cr-main">
        {/* Header */}
        <header className="cr-header">
          <div className="cr-header-left">
            <div className="cr-room-icon">💬</div>
            <div>
              <h2 className="cr-room-title">Collaborative Chat</h2>
              <div className="cr-room-subtitle">
                <span>Room: <strong className="cr-highlight">{roomId}</strong></span>
                <span className="cr-dot-sep">•</span>
                <span>Logged in as: <strong className="cr-highlight">{currentUsername}</strong></span>
              </div>
            </div>
          </div>
          <div className="cr-header-right">
            <div className="cr-status-pill">
              <span className="cr-pulse-dot"></span>
              {users.length} connected
            </div>
          </div>
        </header>

        {/* Message Stream */}
        <div className="cr-messages-wrap">
          {messages.length === 0 ? (
            <div className="cr-empty-state">
              <div className="cr-empty-illustration">👋</div>
              <h3>Welcome to the Room!</h3>
              <p>No messages yet. Break the ice and say hello to your team.</p>
            </div>
          ) : (
            messages.map((msg, index) => {
              const isOwn = msg.username === myUsernameRef.current;
              return (
                <div
                  key={index}
                  className={`cr-message-row ${isOwn ? "cr-row-own" : "cr-row-other"}`}
                >
                  {!isOwn && (
                    <div
                      className="cr-msg-avatar"
                      style={{ backgroundColor: getAvatarColor(msg.username) }}
                    >
                      {getInitial(msg.username)}
                    </div>
                  )}

                  <div className={`cr-bubble ${isOwn ? "cr-bubble-own" : "cr-bubble-other"}`}>
                    {!isOwn && (
                      <span className="cr-sender-name">{msg.username}</span>
                    )}
                    <p className="cr-message-text">{msg.text}</p>
                    <span className="cr-message-time">
                      {msg.time || "Just now"}
                      {isOwn && <span className="cr-check-icon"> ✓</span>}
                    </span>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input Bar */}
        <div className="cr-input-container">
          <div className="cr-input-box">
            <textarea
              className="cr-textarea"
              placeholder={`Message #room as ${currentUsername}... (Press Enter to send)`}
              rows="1"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyPress}
            />
            <button
              className={`cr-send-btn ${inputValue.trim() ? "cr-send-active" : ""}`}
              onClick={sendMessage}
              disabled={!inputValue.trim()}
              title="Send message"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"
                  fill="currentColor"
                />
              </svg>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
