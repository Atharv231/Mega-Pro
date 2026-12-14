import { useEffect, useRef, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import socket from "../socket/socket";
import "./SearchPage.css";

export default function SearchPage() {
  const { roomId } = useParams();
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hello! 👋 I'm your DevMate AI Pair Programmer. Ask me to generate algorithms, debug errors, explain logic, or write code snippets.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [chats, setChats] = useState([
    { id: 1, title: "Getting Started", messages: [] },
  ]);
  const [activeChat, setActiveChat] = useState(1);

  // ── Resizable Sidebar State ──
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const isResizingRef = useRef(false);

  const messagesEndRef = useRef(null);
  const bgCanvasRef = useRef(null);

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

    const stars = Array.from({ length: 110 }, () => [
      Math.random(),
      Math.random(),
      Math.random() * 1.4 + 0.3,
      Math.random() * 6,
    ]);

    const blobs = [
      [0.8, 0.25, "124,58,237"],
      [0.2, 0.75, "79,70,229"],
      [0.82, 0.78, "192,80,220"],
    ].map(([x, y, col]) => {
      const o = document.createElement("canvas");
      o.width = o.height = 256;
      const k = o.getContext("2d");
      const q = k.createRadialGradient(128, 128, 0, 128, 128, 128);
      q.addColorStop(0, `rgba(${col}, 0.16)`);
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
        const R = Math.max(w, h) * 0.25;
        c.drawImage(
          o,
          (x + Math.sin(t * 0.15 + i * 2) * 0.05) * w - R,
          (y + Math.cos(t * 0.12 + i) * 0.06) * h - R,
          R * 2,
          R * 2
        );
      });

      stars.forEach(([x, y, r, p]) => {
        c.fillStyle = `rgba(220, 210, 255, ${0.2 + 0.55 * Math.abs(Math.sin(t * 1.1 + p))})`;
        c.beginPath();
        c.arc(x * w, ((((y - t * 0.004 * r) % 1) + 1) % 1) * h, r, 0, 7);
        c.fill();
      });

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  useEffect(() => {
    socket.emit("join-chat-room", { roomId });
    return () => {
      socket.emit("leave-chat-room", { roomId });
    };
  }, [roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Drag to resize sidebar ──
  const handleMouseDown = useCallback(() => {
    isResizingRef.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const handleMouseMove = (e) => {
      if (!isResizingRef.current) return;
      // Clamp between 180px and 450px
      const newWidth = Math.min(Math.max(e.clientX, 180), 450);
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      isResizingRef.current = false;
      document.body.style.cursor = "default";
      document.body.style.userSelect = "auto";
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  }, []);

  function startNewChat() {
    const id = Date.now();
    setChats((c) => [...c, { id, title: `Chat #${c.length + 1}`, messages: [] }]);
    setActiveChat(id);
    setMessages([
      {
        role: "assistant",
        content: "New conversation ready ✨ Ask me anything about your project.",
      },
    ]);
  }

  async function sendMessage() {
    if (!input.trim() || loading) return;

    const userMessage = { role: "user", content: input };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:5000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages }),
      });

      const data = await res.json();
      const aiMessage = {
        role: "assistant",
        content: data.reply || "I am here to assist you with your code! 🚀",
      };

      setMessages((m) => [...m, aiMessage]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "⚠️ Could not connect to Gemini backend. Check your server connection." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  // Parse markdown code blocks for visual rendering
  const renderMessageContent = (content) => {
    if (!content.includes("```")) {
      return <span>{content}</span>;
    }

    const parts = content.split(/(```[\s\S]*?```)/g);
    return parts.map((part, idx) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const lines = part.slice(3, -3).trim().split("\n");
        const lang = lines[0].match(/^[a-zA-Z0-9_-]+$/) ? lines[0] : "";
        const codeText = lang ? lines.slice(1).join("\n") : lines.join("\n");
        return (
          <pre key={idx} className="ai-code-block">
            <code>{codeText}</code>
          </pre>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="ai-chat-app">
      <canvas ref={bgCanvasRef} className="ai-bg-canvas" />
      {/* ── ADJUSTABLE SIDEBAR ── */}
      <div className="ai-sidebar" style={{ width: `${sidebarWidth}px` }}>
        <div className="ai-sidebar-header">
          <div className="ai-brand">
            <span className="ai-brand-badge">GEMINI</span>
            <span className="ai-brand-title">DevMate AI</span>
          </div>
        </div>

        <button className="ai-new-btn" onClick={startNewChat}>
          <span>+</span> New Conversation
        </button>

        <div className="ai-chat-list">
          {chats.map((c) => (
            <div
              key={c.id}
              onClick={() => setActiveChat(c.id)}
              className={`ai-chat-item ${c.id === activeChat ? "ai-chat-item-active" : ""}`}
            >
              <span className="ai-chat-icon">💬</span>
              <span>{c.title}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── DRAGGABLE RESIZER HANDLE ── */}
      <div
        className="ai-resizer"
        onMouseDown={handleMouseDown}
        title="Drag horizontally to resize"
      />

      {/* ── MAIN CHAT VIEW ── */}
      <div className="ai-chat-area">
        <div className="ai-chat-topbar">
          <div className="ai-topbar-info">
            <div className="ai-bot-avatar">✨</div>
            <div>
              <div className="ai-topbar-title">AI Pair Programmer</div>
              <div className="ai-topbar-desc">Powered by Google Gemini 3.5 Flash-Lite</div>
            </div>
          </div>
          <div className="ai-topbar-pill">
            <span className="ai-green-dot"></span>
            Online & Ready
          </div>
        </div>

        {/* Message feed */}
        <div className="ai-messages-wrap">
          {messages.map((msg, i) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={i}
                className={`ai-msg-row ${isUser ? "ai-msg-user" : "ai-msg-assistant"}`}
              >
                <div className={`ai-sender-avatar ${isUser ? "ai-user-av" : "ai-bot-av"}`}>
                  {isUser ? "You" : "AI"}
                </div>
                <div className={`ai-msg-bubble ${isUser ? "ai-bubble-user" : "ai-bubble-assistant"}`}>
                  {renderMessageContent(msg.content)}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="ai-msg-row ai-msg-assistant">
              <div className="ai-sender-avatar ai-bot-av">AI</div>
              <div className="ai-msg-bubble ai-bubble-assistant">
                <div className="ai-typing-indicator">
                  <span>Gemini is generating response</span>
                  <div className="ai-typing-dots">
                    <span className="ai-typing-dot"></span>
                    <span className="ai-typing-dot"></span>
                    <span className="ai-typing-dot"></span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="ai-input-wrap">
          <div className="ai-input-container">
            <textarea
              className="ai-textarea"
              placeholder="Ask anything (e.g., 'How to debounce in JS?', 'Write a Python BFS algorithm')... Press Enter to send"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />
            <button
              className={`ai-send-btn ${input.trim() ? "ai-send-btn-active" : ""}`}
              onClick={sendMessage}
              disabled={!input.trim() || loading}
            >
              <span>Send</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" fill="currentColor" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
