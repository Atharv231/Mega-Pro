import { useLocation, useNavigate, useParams } from "react-router-dom";
import "./Sidebar.css";

export default function Sidebar({ sidebarOpen, setSidebarOpen }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { roomId } = useParams();

  const isEditor = location.pathname === `/editor/${roomId}`;
  const isAI = location.pathname === `/editor/${roomId}/search`;
  const isChat = location.pathname === `/editor/${roomId}/chat`;

  return (
    <div className="pc-sidebar-shell">
      <aside className="pc-sidebar-dock">
        {/* Editor Explorer Icon */}
        <button
          onClick={() => {
            setSidebarOpen(!sidebarOpen);
            navigate(`/editor/${roomId}`);
          }}
          className={`pc-nav-btn ${isEditor ? "pc-nav-btn-active" : ""}`}
          title="Explorer & Editor"
        >
          {isEditor && <span className="pc-nav-indicator" />}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10 9 9 9 8 9"></polyline>
          </svg>
        </button>

        {/* AI Assistant Bot Icon */}
        <button
          onClick={() => navigate(`/editor/${roomId}/search`)}
          className={`pc-nav-btn ${isAI ? "pc-nav-btn-active" : ""}`}
          title="DevMate AI Assistant"
        >
          {isAI && <span className="pc-nav-indicator" />}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"></path>
          </svg>
        </button>

        {/* Real-time Collaborative Chat Icon */}
        <button
          onClick={() => navigate(`/editor/${roomId}/chat`)}
          className={`pc-nav-btn ${isChat ? "pc-nav-btn-active" : ""}`}
          title="Team Communication Chat"
        >
          {isChat && <span className="pc-nav-indicator" />}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
        </button>

        <div style={{ flex: 1 }} />

        {/* Exit / Return to Landing */}
        <button
          onClick={() => navigate(`/`)}
          className="pc-nav-btn pc-nav-exit"
          title="Exit Room"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 17 21 12 16 7"></polyline>
            <line x1="21" y1="12" x2="9" y2="12"></line>
          </svg>
        </button>
      </aside>
    </div>
  );
}
