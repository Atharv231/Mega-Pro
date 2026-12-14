import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";

import MonacoEditor from "../components/MonacoEditor";
import FileExplorer from "../components/FileExplorer";
import TerminalComponent from "../components/Terminal";

import {
  getFiles,
  getFile,
  createFile,
  createFolder,
  deleteItem,
  renameItem,
} from "../api/fileApi";
import socket from "../socket/socket";
import socket2 from "../socket/socket2";

// Language detection
function langLabel(filename) {
  if (!filename) return "Plain Text";
  const ext = (filename.split(".").pop() || "").toLowerCase();
  const map = {
    js: "JavaScript", mjs: "JavaScript (ESM)", cjs: "JavaScript (CJS)",
    jsx: "React JSX", ts: "TypeScript",
    tsx: "React TSX", py: "Python", html: "HTML5", css: "CSS3",
    json: "JSON", md: "Markdown", sh: "Bash", c: "C", cpp: "C++",
    java: "Java", go: "Go", rs: "Rust", php: "PHP", rb: "Ruby",
    yaml: "YAML", yml: "YAML", xml: "XML", sql: "PostgreSQL",
    lua: "Lua", pl: "Perl", kt: "Kotlin", dart: "Dart",
  };
  return map[ext] || "Plain Text";
}

export default function Workspace() {
  const [fileTree, setFileTree] = useState([]);
  const [currentFile, setCurrentFile] = useState(null);
  const [code, setCode] = useState("");
  const { roomId } = useParams();
  const [savedCode, setSavedCode] = useState("");
  const [dirty, setDirty] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [openTabs, setOpenTabs] = useState([]);
  const [users, setUsers] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [terminalOpen, setTerminalOpen] = useState(true);

  const switchingRef = useRef(false);
  const isLoadingFileRef = useRef(false);

  // Refresh tree
  const refreshFiles = () => {
    getFiles()
      .then((res) => setFileTree(res.data || []))
      .catch(() => setFileTree([]));
  };

  // Join room
  useEffect(() => {
    if (!roomId) return;
    socket.emit("join-room", {
      roomId,
      username: localStorage.getItem("username") || "Dev",
      password: localStorage.getItem("password"),
    });

    socket.on("user-list", (list) => setUsers(list || []));
    refreshFiles();

    socket2.on("fs:changed", () => refreshFiles());

    return () => {
      socket.off("user-list");
      socket2.off("fs:changed");
    };
  }, [roomId]);

  // Load initial file
  useEffect(() => {
    if (fileTree.length > 0 && !currentFile && !switchingRef.current) {
      const findFirstFile = (nodes) => {
        for (const n of nodes) {
          if (n.type === "file") return n.path;
          if (n.children) {
            const f = findFirstFile(n.children);
            if (f) return f;
          }
        }
        return null;
      };
      const first = findFirstFile(fileTree);
      if (first) loadFile(first);
    }
  }, [fileTree]);

  // Load a file
  const loadFile = async (filePath) => {
    if (!filePath || switchingRef.current) return;
    switchingRef.current = true;
    isLoadingFileRef.current = true;

    try {
      const res = await getFile(filePath);
      const text = typeof res.data === "string" ? res.data : JSON.stringify(res.data, null, 2);
      setCode(text);
      setSavedCode(text);
      setCurrentFile(filePath);
      setDirty(false);
      window.currentFile = filePath;
      window.currentCode = text;

      setOpenTabs((prev) => (prev.includes(filePath) ? prev : [...prev, filePath]));
    } catch {
      setCode(`// Empty or newly created: ${filePath}`);
      setSavedCode("");
      setCurrentFile(filePath);
      setDirty(false);
    }

    isLoadingFileRef.current = false;
    switchingRef.current = false;
  };

  // Explicit Save
  const handleSave = () => {
    if (!currentFile) return;
    socket2.emit("file:save", { filename: currentFile, content: code });
    setSavedCode(code);
    setDirty(false);
  };

  // Editor change
  const handleEditorChange = (value) => {
    if (isLoadingFileRef.current) return;
    setCode(value);
    setDirty(value !== savedCode);
    window.currentCode = value;
  };

  // Create file
  const handleCreate = async (filePath) => {
    try {
      await createFile(filePath);
      await refreshFiles();
      loadFile(filePath);
    } catch (err) {
      alert(`Error creating file: ${err.message}`);
    }
  };

  // Create folder
  const handleCreateFolder = async (folderPath) => {
    try {
      await createFolder(folderPath);
      refreshFiles();
    } catch (err) {
      alert(`Error creating folder: ${err.message}`);
    }
  };

  // Delete
  const handleDelete = async (itemPath) => {
    if (!window.confirm(`Delete "${itemPath}"?`)) return;
    try {
      await deleteItem(itemPath);
      refreshFiles();
      if (currentFile === itemPath || currentFile?.startsWith(itemPath + "/")) {
        setCurrentFile(null);
        setCode("");
        setSavedCode("");
        setOpenTabs((t) => t.filter((tab) => tab !== itemPath && !tab.startsWith(itemPath + "/")));
      }
    } catch (err) {
      alert(`Delete error: ${err.message}`);
    }
  };

  // Rename / Move
  const handleRename = async (oldPath, newPath) => {
    try {
      await renameItem(oldPath, newPath);
      setOpenTabs((tabs) =>
        tabs.map((t) =>
          t === oldPath
            ? newPath
            : t.startsWith(oldPath + "/")
            ? newPath + t.slice(oldPath.length)
            : t
        )
      );
      if (currentFile === oldPath) {
        setCurrentFile(newPath);
      } else if (currentFile?.startsWith(oldPath + "/")) {
        setCurrentFile(newPath + currentFile.slice(oldPath.length));
      }
      refreshFiles();
    } catch (err) {
      alert(`Rename error: ${err.response?.data?.error || err.message}`);
    }
  };

  // Run / Stop
  const handleRun = () => {
    if (!currentFile) return;
    setTerminalOpen(true);
    socket2.emit("run:file", { tabId: "main", name: currentFile });
  };

  const handleStop = () => {
    socket2.emit("run:stop", { tabId: "main" });
  };

  // Close tab
  const closeTab = (file, e) => {
    e.stopPropagation();
    const nextTabs = openTabs.filter((t) => t !== file);
    setOpenTabs(nextTabs);
    if (currentFile === file) {
      if (nextTabs.length > 0) {
        loadFile(nextTabs[nextTabs.length - 1]);
      } else {
        setCurrentFile(null);
        setCode("");
      }
    }
  };

  const baseName = (p) => (p ? p.split("/").pop() : "");

  return (
    <div style={{
      height: "100vh",
      display: "flex",
      flexDirection: "column",
      background: "radial-gradient(ellipse at 50% 40%, #2b1d6e 0%, #191347 48%, #120f33 100%)",
      color: "#f5f3ff",
      fontFamily: "'Manrope', -apple-system, sans-serif",
      overflow: "hidden",
      padding: "8px 8px 8px 6px",
      gap: "6px",
      boxSizing: "border-box",
    }}>
      {/* ── Main Area ── */}
      <div style={{ flex: 1, display: "flex", minHeight: 0, gap: "8px" }}>
        {/* Explorer Sidebar */}
        <div style={{
          width: sidebarOpen ? "220px" : "0px",
          overflow: "hidden",
          transition: "width 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
          background: "linear-gradient(155deg, rgba(255, 255, 255, 0.10), rgba(255, 255, 255, 0.03))",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          border: sidebarOpen ? "1px solid rgba(185, 166, 255, 0.28)" : "none",
          borderRadius: "16px",
          flexShrink: 0,
          boxShadow: sidebarOpen ? "0 12px 32px rgba(10, 6, 30, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.18)" : "none",
        }}>
          <FileExplorer
            files={fileTree}
            activeFile={currentFile}
            dirty={dirty}
            onSelect={loadFile}
            onCreate={handleCreate}
            onCreateFolder={handleCreateFolder}
            onDelete={handleDelete}
            onRename={handleRename}
          />
        </div>

        {/* Center Code Editor Area */}
        <div style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
          background: "linear-gradient(155deg, rgba(255, 255, 255, 0.07), rgba(18, 15, 51, 0.85))",
          border: "1px solid rgba(185, 166, 255, 0.28)",
          borderRadius: "16px",
          overflow: "hidden",
          boxShadow: "0 14px 36px rgba(10, 6, 30, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.16)",
        }}>
          {/* Unified Tabs + Actions Header */}
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "rgba(24, 19, 68, 0.88)",
            height: "42px",
            borderBottom: "1px solid rgba(185, 166, 255, 0.22)",
            paddingRight: "10px",
            gap: "8px",
            flexShrink: 0,
          }}>
            {/* Tabs */}
            <div style={{
              display: "flex",
              alignItems: "center",
              height: "100%",
              flex: 1,
              minWidth: 0,
              overflowX: "auto",
              scrollbarWidth: "none",
            }}>
              {openTabs.map((file) => {
                const isActive = file === currentFile;
                return (
                  <div
                    key={file}
                    onClick={() => loadFile(file)}
                    title={file}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "7px",
                      padding: "0 13px",
                      height: "100%",
                      cursor: "pointer",
                      background: isActive ? "rgba(18, 15, 51, 0.96)" : "transparent",
                      borderTop: isActive ? "2px solid #a855f7" : "2px solid transparent",
                      borderRight: "1px solid rgba(185, 166, 255, 0.14)",
                      fontSize: "12.5px",
                      fontWeight: isActive ? 600 : 400,
                      color: isActive ? "#67e8f9" : "#bdb8da",
                      transition: "all 0.15s ease",
                      whiteSpace: "nowrap",
                      boxShadow: isActive ? "inset 0 1px 0 rgba(255,255,255,0.12)" : "none",
                    }}
                  >
                    <span>{baseName(file)}</span>
                    {dirty && isActive && (
                      <span style={{ width: "6px", height: "6px", background: "#f472b6", borderRadius: "50%", boxShadow: "0 0 6px #f472b6" }}></span>
                    )}
                    <span
                      onClick={(e) => closeTab(file, e)}
                      style={{
                        fontSize: "13px",
                        opacity: 0.65,
                        padding: "2px 4px",
                        borderRadius: "4px",
                        cursor: "pointer",
                      }}
                      onMouseEnter={(e) => (e.target.style.opacity = 1)}
                      onMouseLeave={(e) => (e.target.style.opacity = 0.65)}
                    >
                      ×
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Compact Actions & Room Status */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
              <span style={{
                fontSize: "11px",
                color: "#a5f3fc",
                background: "rgba(103, 232, 249, 0.1)",
                border: "1px solid rgba(103, 232, 249, 0.25)",
                padding: "3px 9px",
                borderRadius: "999px",
                display: "flex",
                alignItems: "center",
                gap: "5px",
              }}>
                <span style={{ width: "6px", height: "6px", background: "#34d399", borderRadius: "50%", boxShadow: "0 0 6px #34d399" }} />
                {roomId} · {users.length}
              </span>

              <button
                onClick={handleSave}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 10px",
                  background: dirty
                    ? "linear-gradient(90deg, #6366f1, #a855f7)"
                    : "rgba(255, 255, 255, 0.08)",
                  color: dirty ? "#ffffff" : "#d3cdec",
                  border: "1px solid " + (dirty ? "rgba(240, 171, 252, 0.45)" : "rgba(185, 166, 255, 0.28)"),
                  borderRadius: "7px",
                  fontSize: "11.5px",
                  fontWeight: 600,
                  cursor: "pointer",
                  boxShadow: dirty ? "0 3px 10px rgba(168, 85, 247, 0.4)" : "none",
                }}
              >
                💾 {dirty ? "Save*" : "Save"}
              </button>

              <button
                onClick={handleRun}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  padding: "4px 11px",
                  background: "linear-gradient(135deg, #10b981, #059669)",
                  color: "#ffffff",
                  border: "1px solid rgba(110, 231, 183, 0.45)",
                  borderRadius: "7px",
                  fontSize: "11.5px",
                  fontWeight: 600,
                  cursor: "pointer",
                  boxShadow: "0 3px 10px rgba(16, 185, 129, 0.35)",
                }}
              >
                ▶ Run
              </button>

              <button
                onClick={handleStop}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  padding: "4px 10px",
                  background: "linear-gradient(135deg, #ec4899, #e11d48)",
                  color: "#ffffff",
                  border: "1px solid rgba(251, 207, 232, 0.4)",
                  borderRadius: "7px",
                  fontSize: "11.5px",
                  fontWeight: 600,
                  cursor: "pointer",
                  boxShadow: "0 3px 10px rgba(236, 72, 153, 0.3)",
                }}
              >
                ■ Stop
              </button>

              <button
                onClick={() => setTerminalOpen((v) => !v)}
                title={terminalOpen ? "Hide Terminal" : "Show Terminal"}
                style={{
                  padding: "4px 9px",
                  background: terminalOpen ? "rgba(167, 139, 250, 0.22)" : "rgba(255, 255, 255, 0.06)",
                  color: terminalOpen ? "#c4b5fd" : "#9e96c8",
                  border: "1px solid rgba(185, 166, 255, 0.28)",
                  borderRadius: "7px",
                  fontSize: "11.5px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {terminalOpen ? "⌄ Term" : "⌃ Term"}
              </button>
            </div>
          </div>

          {/* Monaco Editor Container (Maximized Space) */}
          <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
            <MonacoEditor
              code={code}
              onChange={handleEditorChange}
              filename={currentFile}
            />
          </div>

          {/* Collapsible Terminal Component */}
          {terminalOpen && (
            <div style={{ height: "185px", minHeight: "140px", borderTop: "1px solid rgba(185, 166, 255, 0.22)" }}>
              <TerminalComponent />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
